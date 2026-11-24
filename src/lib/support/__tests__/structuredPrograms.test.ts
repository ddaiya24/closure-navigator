import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { createMockDiagnosis } from '@/lib/shared/diagnosis/mockDiagnosis'
import { SUPPORT_PROGRAMS } from '../data/programs'
import type { SupportProgram } from '../data/types'
import { getExpectedSupport } from '../logic/estimate'
import { matchAll } from '../logic/match'
import { isSameProgram, mergePrograms, parseStructuredFile, type StructuredProgramEntry } from '../logic/structuredPrograms'
import { loadStructuredPrograms, STRUCTURED_FILE_PATH } from '../server/loadStructuredPrograms'

const TODAY = '2026-11-22'

/** 구조화 스크립트가 저장하는 모양의 제도 */
function aiProgram(patch: Partial<SupportProgram> = {}): SupportProgram {
  return {
    id: 'bizinfo-PBLN_1',
    name: '마포구 소상공인 폐업 지원금',
    provider: '마포구청',
    category: 'local',
    rules: [{ id: 'leased', field: 'isLeased', op: 'eq', value: true, label: '임차 사업장' }],
    unmappedConditions: ['국세·지방세 체납이 없을 것'],
    benefit: { summary: '폐업 비용 지원', maxAmount: 1_000_000, perPyeong: null },
    timing: { stageId: 'after', title: '마포구 소상공인 폐업 지원금 신청하기' },
    apply: { where: '마포구청', url: 'https://www.bizinfo.go.kr/x?pblancId=PBLN_1', steps: [], documents: [] },
    basis: { asOf: '2026-11-20', sourceUrl: 'https://www.bizinfo.go.kr/x?pblancId=PBLN_1', sourceTitle: '2026년 마포구 폐업 지원금 공고' },
    recruitPeriod: { start: '2026-11-01', end: '2026-12-31' },
    origin: 'ai-structured',
    needsReview: true,
    ...patch,
  }
}

function fileOf(...programs: { announcementId: string; program: unknown }[]) {
  return {
    version: 1,
    items: programs.map((p) => ({ ...p, structuredAt: '2026-11-20', model: 'm', evidence: {}, dropped: [] })),
  }
}

const entry = (announcementId: string, program: SupportProgram): StructuredProgramEntry => ({ announcementId, program })

describe('parseStructuredFile', () => {
  it.each([undefined, null, '', 0, [], {}, { version: 1 }, { items: 'x' }])('파일 내용이 %j이면 빈 목록', (raw) => {
    expect(parseStructuredFile(raw).items).toEqual([])
  })

  it('빈 목록 파일 (지금 저장소의 파일)', () => {
    expect(parseStructuredFile({ version: 1, items: [] })).toEqual({ items: [], skipped: [] })
  })

  it('버전이 다르면 쓰지 않는다', () => {
    const parsed = parseStructuredFile({ version: 2, items: [{ announcementId: 'A', program: aiProgram() }] })
    expect(parsed.items).toEqual([])
    expect(parsed.skipped[0]).toContain('버전')
  })

  it('맞는 항목은 남기고, needsReview·origin은 검토 전 값으로 고정한다', () => {
    const parsed = parseStructuredFile(fileOf({ announcementId: 'PBLN_1', program: aiProgram({ needsReview: false, origin: 'manual' }) }))
    expect(parsed.items).toHaveLength(1)
    expect(parsed.items[0].announcementId).toBe('PBLN_1')
    expect(parsed.items[0].program).toMatchObject({ id: 'bizinfo-PBLN_1', origin: 'ai-structured', needsReview: true })
  })

  it('모양이 틀린 항목만 버리고 이유를 남긴다', () => {
    const badRule = aiProgram({ id: 'bizinfo-2', rules: [{ id: 'x', field: 'age' as never, op: 'gte', value: 40, label: '40세 이상' }] })
    const badStage = aiProgram({ id: 'bizinfo-3', timing: { stageId: 'nowhere' as never, title: 't' } })
    const noSource = aiProgram({ id: 'bizinfo-4', basis: { asOf: '2026-11-20', sourceUrl: '', sourceTitle: '' } })
    const parsed = parseStructuredFile(
      fileOf(
        { announcementId: 'PBLN_1', program: aiProgram() },
        { announcementId: '2', program: badRule },
        { announcementId: '3', program: badStage },
        { announcementId: '4', program: noSource },
        { announcementId: '5', program: 'not-object' },
      ),
    )
    expect(parsed.items.map((i) => i.announcementId)).toEqual(['PBLN_1'])
    expect(parsed.skipped).toHaveLength(4)
    expect(parsed.skipped.join('\n')).toMatch(/rules[\s\S]*timing[\s\S]*basis/)
  })

  it('제도 ID가 겹치면 먼저 나온 것만 쓴다', () => {
    const parsed = parseStructuredFile(fileOf({ announcementId: 'A', program: aiProgram() }, { announcementId: 'B', program: aiProgram() }))
    expect(parsed.items.map((i) => i.announcementId)).toEqual(['A'])
  })
})

describe('mergePrograms', () => {
  const hopeReturn = aiProgram({
    id: 'bizinfo-PBLN_9',
    name: '희망리턴패키지 원스톱폐업지원',
    category: 'closure',
    basis: {
      asOf: '2026-11-20',
      sourceUrl: 'https://www.bizinfo.go.kr/x?pblancId=PBLN_9',
      sourceTitle: '2026년 희망리턴패키지 원스톱 폐업지원 소상공인 모집 공고',
    },
  })

  it('구조화 공고가 없으면 직접 입력한 제도 그대로', () => {
    const merged = mergePrograms(SUPPORT_PROGRAMS, [])
    expect(merged.programs).toEqual(SUPPORT_PROGRAMS)
    expect(merged.latestLinks).toEqual({})
    expect(merged.announcementPrograms).toEqual({})
  })

  it('겹치지 않는 공고는 직접 입력한 제도 뒤에 더한다', () => {
    const merged = mergePrograms(SUPPORT_PROGRAMS, [entry('PBLN_1', aiProgram())])
    expect(merged.programs).toHaveLength(SUPPORT_PROGRAMS.length + 1)
    expect(merged.programs.at(-1)?.id).toBe('bizinfo-PBLN_1')
    expect(merged.announcementPrograms).toEqual({ PBLN_1: ['bizinfo-PBLN_1'] })
  })

  it('희망리턴패키지 공고는 판정에 넣지 않고 직접 입력한 철거비·컨설팅에 최신 공고 링크로 붙인다', () => {
    const merged = mergePrograms(SUPPORT_PROGRAMS, [entry('PBLN_9', hopeReturn)])
    expect(merged.programs).toEqual(SUPPORT_PROGRAMS)
    const link = {
      announcementId: 'PBLN_9',
      title: hopeReturn.basis.sourceTitle,
      url: hopeReturn.basis.sourceUrl,
      asOf: '2026-11-20',
    }
    expect(merged.latestLinks).toEqual({ 'hope-return-demolition': [link], 'hope-return-consulting': [link] })
    expect(merged.announcementPrograms.PBLN_9).toEqual(['hope-return-demolition', 'hope-return-consulting'])
  })

  it('직접 입력한 제도의 근거가 같은 기업마당 공고(pblancId)면 같은 사업', () => {
    const allowance = SUPPORT_PROGRAMS.find((p) => p.id === 'hope-return-reemployment-allowance')!
    const sameNotice = aiProgram({ id: 'bizinfo-x', name: '다른 이름', basis: { ...aiProgram().basis, sourceTitle: '다른 제목' } })
    expect(isSameProgram(allowance, entry('PBLN_000000000117673', sameNotice))).toBe(true)
    expect(isSameProgram(allowance, entry('PBLN_1', sameNotice))).toBe(false)
  })

  it('근거 주소가 같으면 같은 사업 (예: 자영업자 실업급여 정책 뉴스)', () => {
    const benefit = SUPPORT_PROGRAMS.find((p) => p.id === 'self-employed-unemployment-benefit')!
    const news = aiProgram({ name: '구직급여', basis: { ...benefit.basis, sourceTitle: '고용보험 구직급여' } })
    expect(isSameProgram(benefit, entry('SAMPLE', news))).toBe(true)
  })

  it('말 묶음은 모두 들어 있어야 같은 사업 (지자체 재기 지원은 희망리턴패키지와 다른 사업)', () => {
    const restartup = SUPPORT_PROGRAMS.find((p) => p.id === 'hope-return-restartup')!
    const local = aiProgram({ name: '경기도 소상공인 재기사업화 지원', basis: { ...aiProgram().basis, sourceTitle: '경기도 재기사업화 공고' } })
    const national = aiProgram({ name: '희망리턴패키지 재기 사업화', basis: { ...aiProgram().basis, sourceTitle: '-' } })
    expect(isSameProgram(restartup, entry('L', local))).toBe(false)
    expect(isSameProgram(restartup, entry('N', national))).toBe(true) // 띄어쓰기는 무시
  })

  it('직접 입력 제도와 ID가 같은 구조화 공고는 더하지 않는다', () => {
    const clash = aiProgram({ id: 'yellow-umbrella-closure', name: '전혀 다른 공고' })
    expect(mergePrograms(SUPPORT_PROGRAMS, [entry('Z', clash)]).programs).toEqual(SUPPORT_PROGRAMS)
  })

  it('합친 목록은 같은 판정 엔진으로 판정된다 (직접 확인할 조건이 있으면 확인 필요)', () => {
    const { programs } = mergePrograms(SUPPORT_PROGRAMS, [entry('PBLN_1', aiProgram())])
    const groups = matchAll(programs, createMockDiagnosis(TODAY), {}, TODAY)
    expect(groups.check.map((m) => m.programId)).toContain('bizinfo-PBLN_1')
  })

  it('조건을 모두 만족해도 구조화 공고 금액은 검토 전이라 예상 수령액 합계에 넣지 않는다', () => {
    const program = aiProgram({ unmappedConditions: [], region: undefined })
    const { programs } = mergePrograms(SUPPORT_PROGRAMS, [entry('PBLN_1', program)])
    const estimate = getExpectedSupport(createMockDiagnosis(TODAY), {}, TODAY, programs)
    expect(estimate.items.map((i) => i.programId)).not.toContain('bizinfo-PBLN_1')
    expect(estimate.unreviewedPrograms.map((p) => p.programId)).toEqual(['bizinfo-PBLN_1'])
  })
})

describe('loadStructuredPrograms (서버에서 파일 읽기)', () => {
  let dir: string
  beforeAll(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'structured-'))
  })
  afterAll(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('파일이 없으면 빈 목록', async () => {
    expect(await loadStructuredPrograms(path.join(dir, 'none.json'))).toEqual([])
  })

  it('빈 파일이면 빈 목록', async () => {
    const file = path.join(dir, 'empty.json')
    await writeFile(file, '  \n')
    expect(await loadStructuredPrograms(file)).toEqual([])
  })

  it('JSON이 깨졌으면 경고만 남기고 빈 목록', async () => {
    const file = path.join(dir, 'broken.json')
    await writeFile(file, '{ "version": 1, "items": [')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(await loadStructuredPrograms(file)).toEqual([])
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })

  it('맞는 파일이면 항목을 읽는다', async () => {
    const file = path.join(dir, 'ok.json')
    await writeFile(file, JSON.stringify(fileOf({ announcementId: 'PBLN_1', program: aiProgram() })))
    expect((await loadStructuredPrograms(file)).map((i) => i.program.id)).toEqual(['bizinfo-PBLN_1'])
  })

  it('저장소의 실제 파일을 읽을 수 있다 (기본 경로)', async () => {
    expect(STRUCTURED_FILE_PATH).toMatch(/announcements\.structured\.json$/)
    await expect(loadStructuredPrograms()).resolves.toBeInstanceOf(Array)
  })
})
