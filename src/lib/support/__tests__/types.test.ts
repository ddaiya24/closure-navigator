import { describe, expect, it } from 'vitest'
import { createMockDiagnosis } from '@/lib/shared/diagnosis/mockDiagnosis'
import {
  ALLOWED_FIELDS,
  DIAGNOSIS_RULE_FIELDS,
  EXTRA_RULE_FIELDS,
  type EligibilityRule,
  type SupportProgram,
} from '../data/types'

describe('자격 조건 필드 허용 목록', () => {
  it('진단 필드와 추가 질문 필드를 합친 목록이고, 겹치는 이름이 없다', () => {
    expect(ALLOWED_FIELDS).toEqual([...DIAGNOSIS_RULE_FIELDS, ...EXTRA_RULE_FIELDS])
    expect(new Set(ALLOWED_FIELDS).size).toBe(ALLOWED_FIELDS.length)
  })

  it('진단 필드의 앞부분은 실제 진단 정보에 있는 필드다 (세부 이름은 satisfies로 타입 검사에서 확인)', () => {
    const d = createMockDiagnosis('2026-11-18')
    for (const field of DIAGNOSIS_RULE_FIELDS) expect(field.split('.')[0] in d, field).toBe(true)
  })
})

describe('자격 조건 형태 (타입 검사)', () => {
  it('op에 맞는 value만 받는다', () => {
    const rules: EligibilityRule[] = [
      { id: 'a', field: 'operatingYears', op: 'gte', value: 1, label: '운영 기간 1년 이상' },
      { id: 'b', field: 'region', op: 'in', value: ['서울특별시', '경기도'], label: '서울·경기' },
      { id: 'c', field: 'enrolledPrograms.yellowUmbrella', op: 'eq', value: true, label: '노란우산공제 가입' },
      { id: 'd', field: 'annualSales', op: 'exists', value: true, label: '연 매출 입력' },
    ]
    expect(rules).toHaveLength(4)

    // @ts-expect-error gte는 숫자만
    const wrongValue: EligibilityRule = { id: 'x', field: 'operatingYears', op: 'gte', value: '1', label: '-' }
    // @ts-expect-error 허용 목록에 없는 필드
    const wrongField: EligibilityRule = { id: 'y', field: 'businessNumber', op: 'exists', value: true, label: '-' }
    expect([wrongValue, wrongField]).toHaveLength(2)
  })

  it('지원제도 예시가 타입을 만족한다 (로드맵 항목 ID 포함)', () => {
    const program: SupportProgram = {
      id: 'example-demolition',
      name: '예시 철거비 지원',
      provider: '예시 기관',
      category: 'closure',
      rules: [{ id: 'leased', field: 'isLeased', op: 'eq', value: true, label: '임차 사업장' }],
      unmappedConditions: ['국세 체납이 없을 것'],
      benefit: { summary: '철거비 일부 지원', maxAmount: 4_000_000, perPyeong: 200_000 },
      timing: {
        stageId: 'demolition',
        title: '철거비 지원 신청하기',
        mustBeforeItemIds: ['demolition.proceed'],
        deadlineRule: { base: 'closureDate', kind: 'offsetDays', value: -45, shift: 'backward', recommended: true },
      },
      apply: { where: '예시 누리집', url: 'https://example.com', steps: ['신청서 작성'], documents: ['사업자등록증'] },
      basis: { asOf: '2026-11-18', sourceUrl: 'https://example.com/notice', sourceTitle: '예시 공고' },
      origin: 'manual',
    }
    expect(program.timing.mustBeforeItemIds).toEqual(['demolition.proceed'])

    // @ts-expect-error 없는 로드맵 항목 ID
    const wrongItem: SupportProgram['timing'] = { stageId: 'demolition', title: '-', mustBeforeItemIds: ['demolition.typo'] }
    expect(wrongItem).toBeDefined()
  })
})
