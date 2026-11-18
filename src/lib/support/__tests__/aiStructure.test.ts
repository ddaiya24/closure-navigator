import { describe, expect, it } from 'vitest'
import { STAGES } from '@/lib/roadmap/data/stages'
import structuredFile from '../data/announcements.structured.json'
import { ALLOWED_FIELDS } from '../data/types'
import type { Announcement } from '../logic/announcements'
import {
  RULE_OPS,
  STRUCTURE_SYSTEM_PROMPT,
  announcementSourceText,
  buildStructureTool,
  evidenceInSource,
  validateStructuredOutput,
  type StructuredAnnouncementsFile,
} from '../logic/aiStructure'

const stageIds = STAGES.map((s) => s.id)
const ctx = { allowedFields: ALLOWED_FIELDS, stageIds, today: '2026-11-18' }

const announcement: Announcement = {
  id: 'PBLN_1',
  title: '2026년 점포 철거비 지원 공고',
  agency: '소상공인시장진흥공단',
  region: null,
  recruitStart: '2026-11-01',
  recruitEnd: '2026-12-31',
  url: 'https://www.bizinfo.go.kr/x?pblancId=PBLN_1',
  bodyText:
    '폐업 예정 소상공인의 점포 철거비를 지원합니다. 지원 대상: 임차 사업장을 운영하는 소상공인. ' +
    '운영기간 60일 이상. 국세 체납자는 제외. 지원금액: 최대 600만원 (평당 20만원).',
}

/** 문제없는 AI 출력 */
function goodOutput() {
  return {
    name: '점포 철거비 지원',
    provider: '소상공인시장진흥공단',
    category: 'closure',
    stageId: 'decide',
    rules: [
      { id: 'leased', field: 'isLeased', op: 'eq', value: true, label: '임차 사업장', evidence: '임차 사업장을 운영하는 소상공인' },
    ],
    unmappedConditions: [
      { text: '운영기간 60일 이상', evidence: '운영기간 60일 이상' },
      { text: '국세 체납자 제외', evidence: '국세 체납자는 제외' },
    ],
    benefit: {
      summary: '점포 철거비 지원',
      maxAmount: 6_000_000,
      maxAmountEvidence: '최대 600만원',
      perPyeong: 200_000,
      perPyeongEvidence: '평당  20만원', // 공백 차이는 허용
    },
    apply: { where: null, steps: [], documents: [] },
    region: null,
  }
}

describe('validateStructuredOutput: 통과', () => {
  it("문제없는 출력 → origin 'ai-structured', needsReview, 원문 링크, 접수 기간은 기업마당 날짜", () => {
    const { program, evidence, dropped } = validateStructuredOutput(goodOutput(), announcement, ctx)
    expect(dropped).toEqual([])
    expect(program).toMatchObject({
      id: 'bizinfo-PBLN_1',
      origin: 'ai-structured',
      needsReview: true,
      category: 'closure',
      rules: [{ id: 'leased', field: 'isLeased', op: 'eq', value: true, label: '임차 사업장' }],
      unmappedConditions: ['운영기간 60일 이상', '국세 체납자 제외'],
      benefit: { summary: '점포 철거비 지원', maxAmount: 6_000_000, perPyeong: 200_000 },
      timing: { stageId: 'decide', title: '점포 철거비 지원 신청하기' },
      apply: { where: '공고 원문 참고', url: announcement.url, steps: [], documents: [] },
      recruitPeriod: { start: '2026-11-01', end: '2026-12-31' },
      basis: { asOf: '2026-11-18', sourceUrl: announcement.url, sourceTitle: announcement.title },
    })
    expect(evidence.rules.leased).toBe('임차 사업장을 운영하는 소상공인')
    expect(evidence.maxAmount).toBe('최대 600만원')
  })

  it('접수 기간을 모르면 recruitNote로 안내한다', () => {
    const { program } = validateStructuredOutput(goodOutput(), { ...announcement, recruitStart: null, recruitEnd: null }, ctx)
    expect(program?.recruitPeriod).toBeUndefined()
    expect(program?.recruitNote).toBe('공고 원문에서 접수 기간을 확인해 주세요')
  })
})

describe('validateStructuredOutput: 버리는 항목', () => {
  it('허용되지 않은 필드·비교 방식, op와 맞지 않는 값, 원문에 없는 근거의 조건은 버리고 로그를 남긴다', () => {
    const output = goodOutput()
    output.rules.push(
      { id: 'credit', field: 'creditScore', op: 'gte', value: 700, label: '신용점수', evidence: '임차 사업장' } as never,
      { id: 'like', field: 'industry', op: 'like', value: 'x', label: '업종', evidence: '소상공인' } as never,
      { id: 'years', field: 'operatingYears', op: 'gte', value: '1', label: '운영 1년', evidence: '운영기간' } as never,
      { id: 'made-up', field: 'employeeCount', op: 'lte', value: 5, label: '직원 5명 이하', evidence: '상시근로자 5인 미만' } as never,
    )
    const { program, dropped } = validateStructuredOutput(output, announcement, ctx)
    expect(program?.rules.map((r) => r.id)).toEqual(['leased'])
    expect(dropped).toEqual([
      "[조건] 신용점수: 허용되지 않은 필드 'creditScore'",
      "[조건] 업종: 허용되지 않은 비교 방식 'like'",
      '[조건] 운영 1년: gte/lte는 숫자만',
      '[조건] 직원 5명 이하: 근거 문장이 원문에 없음 (상시근로자 5인 미만)',
    ])
  })

  it('근거가 원문에 없는 금액은 null, 근거 없는 직접 확인 조건은 버린다', () => {
    const output = goodOutput()
    output.benefit.maxAmount = 10_000_000
    output.benefit.maxAmountEvidence = '최대 1,000만원'
    output.unmappedConditions.push({ text: '신용불량자 제외', evidence: '신용불량자는 제외' })
    const { program, dropped } = validateStructuredOutput(output, announcement, ctx)
    expect(program?.benefit.maxAmount).toBeNull()
    expect(program?.unmappedConditions).not.toContain('신용불량자 제외')
    expect(dropped).toContain('[금액] 최대 금액 10000000: 근거 문장이 원문에 없음')
    expect(dropped).toContain('[직접 확인 조건] 신용불량자 제외: 근거 문장이 원문에 없음')
  })

  it('스키마에 맞지 않거나 원문 링크가 없으면 공고 전체를 버린다', () => {
    expect(validateStructuredOutput({ ...goodOutput(), stageId: 'unknown' }, announcement, ctx)).toMatchObject({
      program: null,
      dropped: ['[공고 전체] 스키마 불일치: stageId'],
    })
    expect(validateStructuredOutput({ ...goodOutput(), name: '' }, announcement, ctx).program).toBeNull()
    expect(validateStructuredOutput('문자열', announcement, ctx).program).toBeNull()
    expect(validateStructuredOutput(goodOutput(), { ...announcement, url: '' }, ctx).dropped).toEqual(['[공고 전체] 원문 링크가 없음'])
  })

  it('같은 조건 id는 겹치지 않게 바꾼다', () => {
    const output = goodOutput()
    output.rules.push({ ...output.rules[0] })
    expect(validateStructuredOutput(output, announcement, ctx).program?.rules.map((r) => r.id)).toEqual(['leased', 'leased-2'])
  })
})

describe('evidenceInSource', () => {
  const source = announcementSourceText(announcement)
  it('공백·따옴표 차이는 무시, 2글자 미만·문자열 아님은 거부', () => {
    expect(evidenceInSource('최대600만원', source)).toBe(true)
    expect(evidenceInSource('"국세 체납자는 제외"', source)).toBe(true)
    expect(evidenceInSource('최', source)).toBe(false)
    expect(evidenceInSource(null, source)).toBe(false)
    expect(evidenceInSource('최대 700만원', source)).toBe(false)
  })
})

describe('도구 스키마 (strict)', () => {
  const tool = buildStructureTool(ALLOWED_FIELDS, stageIds)

  /** strict 도구 규칙: 모든 객체는 additionalProperties: false이고 모든 속성이 required */
  function checkObjects(schema: unknown, path = 'input_schema'): string[] {
    if (typeof schema !== 'object' || schema === null) return []
    const s = schema as Record<string, unknown>
    const errors: string[] = []
    if (s.type === 'object') {
      if (s.additionalProperties !== false) errors.push(`${path}: additionalProperties`)
      const keys = Object.keys((s.properties as object) ?? {})
      if (JSON.stringify([...(s.required as string[])].sort()) !== JSON.stringify(keys.sort())) errors.push(`${path}: required`)
    }
    for (const [k, v] of Object.entries(s)) {
      if (Array.isArray(v)) v.forEach((x, i) => errors.push(...checkObjects(x, `${path}.${k}[${i}]`)))
      else errors.push(...checkObjects(v, `${path}.${k}`))
    }
    return errors
  }

  it('strict: true, 모든 객체 additionalProperties false + 모든 속성 required, 지원하지 않는 숫자·길이 제약 없음', () => {
    expect(tool.strict).toBe(true)
    expect(checkObjects(tool.input_schema)).toEqual([])
    expect(JSON.stringify(tool.input_schema)).not.toMatch(/minimum|maximum|minLength|maxLength|multipleOf/)
  })

  it('조건 필드·비교 방식·단계는 허용 목록만', () => {
    const rule = tool.input_schema.properties.rules as { items: { properties: Record<string, { enum?: string[] }> } }
    expect(rule.items.properties.field.enum).toEqual([...ALLOWED_FIELDS])
    expect(rule.items.properties.op.enum).toEqual([...RULE_OPS])
    expect((tool.input_schema.properties.stageId as { enum: string[] }).enum).toEqual(stageIds)
  })

  it('지시문에 꼭 들어갈 원칙 (추측 금지, 진단으로 못 쓰는 조건은 unmappedConditions, evidence)', () => {
    expect(STRUCTURE_SYSTEM_PROMPT).toContain('공고문에 적힌 내용만 추출한다')
    expect(STRUCTURE_SYSTEM_PROMPT).toContain('추측해서 만들지 않는다')
    expect(STRUCTURE_SYSTEM_PROMPT).toContain('unmappedConditions에 공고문 문장 그대로')
    expect(STRUCTURE_SYSTEM_PROMPT).toContain('evidence')
    // 시험 실행에서 본 오해석을 막는 규칙: 의사 표현은 rules로 바꾸지 않음, 신청 시점·절차는 조건이 아님
    expect(STRUCTURE_SYSTEM_PROMPT).toContain('의사·의지를 나타내는 표현')
    expect(STRUCTURE_SYSTEM_PROMPT).toContain('신청 시점이나 절차')
    for (const field of ALLOWED_FIELDS) expect(STRUCTURE_SYSTEM_PROMPT, field).toContain(field)
  })
})

describe('announcements.structured.json', () => {
  const file = structuredFile as StructuredAnnouncementsFile

  it('저장 파일 형식: AI 구조화 결과는 모두 검토 필요, 허용 필드만, 원문 링크 있음', () => {
    expect(file.version).toBe(1)
    for (const item of file.items) {
      expect(item.program.origin).toBe('ai-structured')
      expect(item.program.needsReview).toBe(true)
      expect(item.program.basis.sourceUrl).toMatch(/^https:\/\//)
      for (const rule of item.program.rules) expect(ALLOWED_FIELDS).toContain(rule.field)
    }
  })
})
