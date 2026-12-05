/**
 * 예상 수령액 (순수 함수, 브라우저 API 없음).
 * 재무·세금 시뮬레이터가 가져다 쓸 수 있게 공개 API(getExpectedSupport)로 내보낸다.
 */
import type { Diagnosis } from '@/lib/shared/diagnosis'
import { todayString } from '@/lib/shared/deadline'
import { SUPPORT_PROGRAMS } from '../data/programs'
import type { ProgramMatch, SupportExtraInfo, SupportProgram } from '../data/types'
import { readFieldValue } from './fieldValue'
import { applyConfirmed } from './confirmed'
import { matchAll } from './match'

/**
 * 금액 계산 근거
 * - area: 매장 면적 × 평당 금액 (최대 금액을 넘지 않게)
 * - max : 공고의 최대 금액 (실제로는 이보다 적을 수 있다)
 */
export type EstimateBasis = 'area' | 'max'

export interface EstimateItem {
  programId: string
  programName: string
  /** 예상 금액 (원) */
  amount: number
  basis: EstimateBasis
}

export interface ExcludedProgram {
  programId: string
  programName: string
}

export interface SupportEstimate {
  /** 예상 금액 합계 (원) */
  total: number
  /** 제도별 예상 금액 (금액을 알 수 있는 제도만) */
  items: EstimateItem[]
  /** 금액을 알 수 없어 합계에서 뺀 제도 (최대 금액·평당 금액 모두 없음, 또는 평당 금액만 있는데 면적을 모름) */
  excludedPrograms: ExcludedProgram[]
  /** 사람이 검토하기 전인 AI 구조화 공고(origin 'ai-structured')라 금액을 믿을 수 없어 합계에서 뺀 제도 */
  unreviewedPrograms: ExcludedProgram[]
  /** 합계에 최대 금액 기준으로 계산한 제도가 있으면 true (실제 수령액은 더 적을 수 있다) */
  isMaxBased: boolean
}

/** 제도 하나의 예상 금액. 알 수 없으면 null */
export function estimateProgram(
  program: SupportProgram,
  diagnosis: Diagnosis,
  extraInfo: SupportExtraInfo,
): Omit<EstimateItem, 'programId' | 'programName'> | null {
  const { maxAmount, perPyeong } = program.benefit
  if (perPyeong !== null) {
    const area = readFieldValue('storeAreaPyeong', diagnosis, extraInfo)
    if (typeof area === 'number') {
      const byArea = Math.round(area * perPyeong)
      return { amount: maxAmount === null ? byArea : Math.min(byArea, maxAmount), basis: 'area' }
    }
  }
  return maxAmount === null ? null : { amount: maxAmount, basis: 'max' }
}

/** 판정 결과 목록의 예상 금액을 합산한다 (어떤 판정을 넣을지는 부르는 쪽이 정한다) */
export function estimateMatches(
  matches: readonly ProgramMatch[],
  programs: readonly SupportProgram[],
  diagnosis: Diagnosis,
  extraInfo: SupportExtraInfo,
): SupportEstimate {
  const byId = new Map(programs.map((p) => [p.id, p]))
  const items: EstimateItem[] = []
  const excludedPrograms: ExcludedProgram[] = []
  const unreviewedPrograms: ExcludedProgram[] = []
  for (const match of matches) {
    const program = byId.get(match.programId)
    if (!program) continue
    // AI가 공고문에서 뽑은 금액은 사람이 검토하기 전이라 합계에 넣지 않는다
    if (program.origin === 'ai-structured') {
      unreviewedPrograms.push({ programId: program.id, programName: program.name })
      continue
    }
    const estimate = estimateProgram(program, diagnosis, extraInfo)
    if (estimate) items.push({ programId: program.id, programName: program.name, ...estimate })
    else excludedPrograms.push({ programId: program.id, programName: program.name })
  }
  return {
    total: items.reduce((sum, item) => sum + item.amount, 0),
    items,
    excludedPrograms,
    unreviewedPrograms,
    isMaxBased: items.some((item) => item.basis === 'max'),
  }
}

/**
 * 받을 수 있는 지원(판정 'eligible' + 사용자가 확정한 제도)의 예상 수령액.
 * 재무·세금 시뮬레이터가 쓰는 공개 함수다. 서버·브라우저 어디서나 부를 수 있다.
 *
 * const estimate = getExpectedSupport(diagnosis, extraInfo)
 * estimate.total // 원
 *
 * @param today 오늘 (YYYY-MM-DD). 모집이 끝난 사업은 뺀다. 기본값은 기기의 오늘 날짜
 * @param programs 판정할 제도 (기본값: 주요 지원제도 데이터)
 * @param confirmedIds 사용자가 '지원제도 확정'을 누른 제도 id (store/confirmedStore의 getConfirmed)
 */
export function getExpectedSupport(
  diagnosis: Diagnosis,
  extraInfo: SupportExtraInfo = {},
  today: string = todayString(),
  programs: readonly SupportProgram[] = SUPPORT_PROGRAMS,
  confirmedIds: readonly string[] = [],
): SupportEstimate {
  const groups = applyConfirmed(matchAll(programs, diagnosis, extraInfo, today), confirmedIds)
  return estimateMatches(groups.eligible, programs, diagnosis, extraInfo)
}
