/**
 * 지원제도 자격 판정 (순수 함수, 브라우저 API 없음).
 * 서버(라우트·서버 컴포넌트)와 브라우저 양쪽에서 쓴다.
 */
import type { Diagnosis } from '@/lib/shared/diagnosis'
import type {
  EligibilityField,
  ProgramMatch,
  ProgramVerdict,
  RuleResult,
  SupportExtraInfo,
  SupportProgram,
} from '../data/types'
import { evaluateRule, NATIONWIDE, regionMatches } from './evaluate'
import { formatRegion, readRegion } from './fieldValue'

/** 지역 공고 조건을 판정 결과에 넣을 때 쓰는 ID */
export const PROGRAM_REGION_RULE_ID = 'program-region'

/**
 * 모집 상태 (오늘 기준)
 * - upcoming: 모집 시작 전
 * - open    : 모집 중, 또는 모집 기간이 날짜로 정해지지 않음 (상시·예산 소진 시까지)
 * - closed  : 모집 마감
 */
export type RecruitStatus = 'upcoming' | 'open' | 'closed'

export function getRecruitStatus(program: SupportProgram, today: string): RecruitStatus {
  const period = program.recruitPeriod
  if (!period) return 'open'
  if (today < period.start) return 'upcoming'
  if (today > period.end) return 'closed'
  return 'open'
}

/** 지역 공고 조건 (전국이거나 지역이 없으면 조건 없음) */
function evaluateProgramRegion(program: SupportProgram, diagnosis: Diagnosis, extra: SupportExtraInfo): RuleResult | null {
  const target = program.region?.trim()
  if (!target || target === NATIONWIDE) return null
  const region = readRegion(diagnosis, extra)
  const ok = region ? regionMatches(target, region) : null
  return {
    ruleId: PROGRAM_REGION_RULE_ID,
    label: `${target} 소재 사업장`,
    status: ok === null ? 'unknown' : ok ? 'pass' : 'fail',
    userValue: region ? formatRegion(region) : null,
  }
}

/**
 * 제도 하나를 판정한다.
 * - 조건 중 fail이 하나라도 있으면 'ineligible'
 * - fail은 없고 unknown·afterClosure(폐업 후 만족)가 있거나, 진단으로 판정할 수 없는 조건 원문(unmappedConditions)이 있으면 'check'
 * - 모두 pass면 'eligible'
 * - 지역 공고는 지역이 맞을 때만 대상, 사용자 지역을 모르면 'check' (전국이면 지역을 보지 않는다)
 * - 모집 시작 전인 사업은 조건을 모두 만족해도 'check'
 */
export function matchProgram(
  program: SupportProgram,
  diagnosis: Diagnosis,
  extraInfo: SupportExtraInfo,
  today: string,
): ProgramMatch {
  const ruleResults = program.rules.map((rule) => evaluateRule(rule, diagnosis, extraInfo, today))
  const regionResult = evaluateProgramRegion(program, diagnosis, extraInfo)
  if (regionResult) ruleResults.push(regionResult)

  const missingFields = [
    ...new Set<EligibilityField>([
      ...program.rules.filter((_, i) => ruleResults[i].status === 'unknown').map((rule) => rule.field),
      ...(regionResult?.status === 'unknown' ? (['region'] as const) : []),
    ]),
  ]

  let verdict: ProgramVerdict
  if (ruleResults.some((r) => r.status === 'fail')) verdict = 'ineligible'
  else if (
    ruleResults.some((r) => r.status === 'unknown' || r.status === 'afterClosure') ||
    program.unmappedConditions.length > 0 ||
    getRecruitStatus(program, today) === 'upcoming'
  )
    verdict = 'check'
  else verdict = 'eligible'

  return { programId: program.id, verdict, ruleResults, missingFields }
}

export interface MatchGroups {
  /** 모든 조건을 만족함 */
  eligible: ProgramMatch[]
  /** 추가 정보나 직접 확인이 필요함 (모집 시작 전 사업 포함) */
  check: ProgramMatch[]
  /** 맞지 않는 조건이 있음 */
  ineligible: ProgramMatch[]
}

/**
 * 여러 제도를 판정해 세 그룹으로 나눈다. 모집이 끝난 사업은 뺀다.
 * 각 그룹 안의 순서는 programs 순서를 따른다.
 */
export function matchAll(
  programs: readonly SupportProgram[],
  diagnosis: Diagnosis,
  extraInfo: SupportExtraInfo,
  today: string,
): MatchGroups {
  const groups: MatchGroups = { eligible: [], check: [], ineligible: [] }
  for (const program of programs) {
    if (getRecruitStatus(program, today) === 'closed') continue
    const match = matchProgram(program, diagnosis, extraInfo, today)
    groups[match.verdict].push(match)
  }
  return groups
}
