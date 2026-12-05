import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Diagnosis } from '@/lib/shared/diagnosis'
import { createMockDiagnosis } from '@/lib/shared/diagnosis/mockDiagnosis'
import { SUPPORT_PROGRAMS } from '../data/programs'
import type { SupportProgram } from '../data/types'
import { estimateMatches, estimateProgram, getExpectedSupport } from '../logic/estimate'
import { matchAll } from '../logic/match'
import { SUPPORT_ESTIMATE_STORAGE_KEY, getStoredSupportEstimate, saveSupportEstimate } from '../store/estimateStore'

const TODAY = '2026-11-18'
/** 서울 마포구, 임차, 전용면적 66㎡(약 19.97평) */
const diagnosis = (patch: Partial<Diagnosis> = {}): Diagnosis => ({ ...createMockDiagnosis(TODAY), ...patch })

function program(id: string, benefit: Partial<SupportProgram['benefit']>, patch: Partial<SupportProgram> = {}): SupportProgram {
  return {
    id,
    name: `${id} 지원`,
    provider: '시험 기관',
    category: 'closure',
    rules: [],
    unmappedConditions: [],
    benefit: { summary: '-', maxAmount: null, perPyeong: null, ...benefit },
    timing: { stageId: 'decide', title: '-' },
    apply: { where: '-', url: 'https://example.com', steps: [], documents: [] },
    basis: { asOf: TODAY, sourceUrl: 'https://example.com', sourceTitle: '-' },
    origin: 'manual',
    ...patch,
  }
}

const demolition = program('demolition', { maxAmount: 6_000_000, perPyeong: 200_000 })

describe('estimateProgram: 평당 금액이 있는 제도', () => {
  it('면적이 있으면 면적 × 평당 금액 (추가 질문 답 우선)', () => {
    expect(estimateProgram(demolition, diagnosis(), { storeAreaPyeong: 20 })).toEqual({ amount: 4_000_000, basis: 'area' })
  })

  it('면적으로 계산한 값이 최대 금액을 넘으면 최대 금액', () => {
    expect(estimateProgram(demolition, diagnosis(), { storeAreaPyeong: 40 })).toEqual({ amount: 6_000_000, basis: 'area' })
  })

  it('추가 질문이 없으면 진단 정보의 ㎡를 평으로 바꿔 쓴다', () => {
    expect(estimateProgram(demolition, diagnosis({ storeAreaM2: 66.12 }), {})).toEqual({ amount: 4_000_000, basis: 'area' })
  })

  it("면적을 모르면 최대 금액으로 계산하고 '최대 기준'", () => {
    expect(estimateProgram(demolition, diagnosis({ storeAreaM2: undefined }), {})).toEqual({ amount: 6_000_000, basis: 'max' })
  })

  it('평당 금액만 있고 면적을 모르면 금액을 알 수 없다', () => {
    const perPyeongOnly = program('p', { perPyeong: 100_000 })
    expect(estimateProgram(perPyeongOnly, diagnosis({ storeAreaM2: undefined }), {})).toBeNull()
    expect(estimateProgram(perPyeongOnly, diagnosis(), { storeAreaPyeong: 10 })).toEqual({ amount: 1_000_000, basis: 'area' })
  })
})

describe('estimateProgram: 그 밖의 제도', () => {
  it("최대 금액만 있으면 최대 금액('최대 기준'), 둘 다 없으면 null", () => {
    expect(estimateProgram(program('m', { maxAmount: 1_000_000 }), diagnosis(), {})).toEqual({ amount: 1_000_000, basis: 'max' })
    expect(estimateProgram(program('n', {}), diagnosis(), {})).toBeNull()
  })
})

describe('getExpectedSupport', () => {
  const programs = [
    demolition,
    program('allowance', { maxAmount: 1_000_000 }),
    program('own-money', {}), // 노란우산처럼 정해진 금액이 없는 제도
    program('needs-check', { maxAmount: 9_000_000 }, { unmappedConditions: ['직접 확인'] }), // '확인 필요' → 합계에서 빠짐
    program('not-eligible', { maxAmount: 9_000_000 }, { rules: [{ id: 'l', field: 'isLeased', op: 'eq', value: false, label: '-' }] }),
    program('ended', { maxAmount: 9_000_000 }, { recruitPeriod: { start: '2026-01-01', end: '2026-02-01' } }),
  ]

  it("'받을 수 있음' 제도만 합산하고, 금액 미확인 제도와 최대 기준 여부를 알려 준다", () => {
    const estimate = getExpectedSupport(diagnosis(), { storeAreaPyeong: 20 }, TODAY, programs)
    expect(estimate).toEqual({
      total: 5_000_000,
      items: [
        { programId: 'demolition', programName: 'demolition 지원', amount: 4_000_000, basis: 'area' },
        { programId: 'allowance', programName: 'allowance 지원', amount: 1_000_000, basis: 'max' },
      ],
      excludedPrograms: [{ programId: 'own-money', programName: 'own-money 지원' }],
      unreviewedPrograms: [],
      isMaxBased: true,
    })
  })

  it('면적 기준 제도만 있으면 isMaxBased는 false', () => {
    const estimate = getExpectedSupport(diagnosis(), { storeAreaPyeong: 10 }, TODAY, [demolition])
    expect(estimate).toMatchObject({ total: 2_000_000, isMaxBased: false })
  })

  it('받을 수 있는 지원이 없으면 0원, 빈 목록', () => {
    expect(getExpectedSupport(diagnosis(), {}, TODAY, [])).toEqual({
      total: 0,
      items: [],
      excludedPrograms: [],
      unreviewedPrograms: [],
      isMaxBased: false,
    })
  })

  it('실제 데이터: 지금은 모든 제도에 직접 확인할 조건이 있어 받을 수 있음 0개 → 0원', () => {
    expect(getExpectedSupport(diagnosis(), {}, TODAY).total).toBe(0)
  })

  it("사용자가 확정한 '확인 필요' 제도는 합계에 들어간다", () => {
    const programs = [program('a', { maxAmount: 1_000_000 }, { unmappedConditions: ['직접 확인할 조건'] })]
    expect(getExpectedSupport(diagnosis(), {}, TODAY, programs).total).toBe(0)
    expect(getExpectedSupport(diagnosis(), {}, TODAY, programs, ['a']).total).toBe(1_000_000)
  })

  it("estimateMatches로 '확인 필요'까지 포함해 계산할 수 있다 (화면 안내용)", () => {
    const groups = matchAll(SUPPORT_PROGRAMS, diagnosis(), {}, TODAY)
    const withCheck = estimateMatches([...groups.eligible, ...groups.check], SUPPORT_PROGRAMS, diagnosis(), {})
    // 철거비 600만 + 전직장려수당 100만, 컨설팅·노란우산은 금액 미확인
    expect(withCheck.total).toBe(7_000_000)
    expect(withCheck.excludedPrograms.map((p) => p.programId)).toEqual(['hope-return-consulting', 'yellow-umbrella-closure'])
  })
})

describe('검토 전 AI 구조화 공고', () => {
  it('금액이 있어도 합계에 넣지 않고 unreviewedPrograms로 따로 알린다', () => {
    const ai = { ...SUPPORT_PROGRAMS[0], id: 'bizinfo-X', name: '자동 정리 공고', rules: [], unmappedConditions: [], origin: 'ai-structured' as const, needsReview: true, benefit: { summary: '-', maxAmount: 1_000_000, perPyeong: null }, recruitPeriod: undefined }
    const estimate = getExpectedSupport(diagnosis(), {}, TODAY, [ai])
    expect(estimate).toEqual({
      total: 0,
      items: [],
      excludedPrograms: [],
      unreviewedPrograms: [{ programId: 'bizinfo-X', programName: '자동 정리 공고' }],
      isMaxBased: false,
    })
  })
})

describe('예상 수령액 저장소', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('서버(localStorage 없음)에서는 저장을 건너뛰고 읽으면 null', () => {
    expect(() => saveSupportEstimate({ total: 1, items: [], excludedPrograms: [], unreviewedPrograms: [], isMaxBased: false }, TODAY)).not.toThrow()
    expect(getStoredSupportEstimate()).toBeNull()
  })

  it(`'${SUPPORT_ESTIMATE_STORAGE_KEY}'에 계산한 날짜와 함께 저장하고, 같은 값이면 다시 쓰지 않는다`, () => {
    const data = new Map<string, string>()
    const setItem = vi.fn((k: string, v: string) => void data.set(k, v))
    vi.stubGlobal('localStorage', { getItem: (k: string) => data.get(k) ?? null, setItem })
    const estimate = getExpectedSupport(diagnosis(), { storeAreaPyeong: 20 }, TODAY, [demolition])
    saveSupportEstimate(estimate, TODAY)
    saveSupportEstimate(estimate, TODAY)
    expect(setItem).toHaveBeenCalledOnce()
    expect(getStoredSupportEstimate()).toEqual({ ...estimate, calculatedOn: TODAY })
  })

  it('손상된 값은 null', () => {
    vi.stubGlobal('localStorage', { getItem: () => '{"total":"많이"}' })
    expect(getStoredSupportEstimate()).toBeNull()
  })
})
