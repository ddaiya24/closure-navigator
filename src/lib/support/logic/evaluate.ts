/**
 * 자격 조건 하나를 판정한다 (순수 함수, 브라우저 API 없음).
 * 값이 없거나 모르면 항상 'unknown'이다. 'fail'은 값을 알고 조건에 맞지 않을 때만 나온다.
 */
import type { Diagnosis } from '@/lib/shared/diagnosis'
import type { EligibilityRule, RuleResult, RuleScalar, SupportExtraInfo } from '../data/types'
import { formatRegion, readFieldValue, readRegion, type RegionValue } from './fieldValue'

type Status = RuleResult['status']

/**
 * 폐업 예정인 사용자가 '폐업 완료'를 요구하는 조건을 만났는지.
 * 폐업하면 만족하므로 fail이 아니라 afterClosure로 본다 (폐업 후 신청하는 제도가 '해당 없음'으로 숨지 않게).
 */
function requiresClosedOnly(rule: EligibilityRule): boolean {
  if (rule.field !== 'closureStatus') return false
  if (rule.op === 'eq') return rule.value === 'closed'
  if (rule.op === 'in') return rule.value.includes('closed') && !rule.value.includes('planned')
  return false
}

/** 전국 대상을 뜻하는 지역 값 */
export const NATIONWIDE = '전국'

/**
 * 지역 하나가 사용자 소재지에 맞는지.
 * 지역 값은 '전국', '시·도', '시·도 시·군·구' 중 하나다.
 * - 시·군·구 단위 조건인데 사용자의 시·군·구를 모르면 판정할 수 없다 (null)
 */
export function regionMatches(target: string, user: RegionValue): boolean | null {
  const [targetSido, ...rest] = target.trim().split(/\s+/)
  const targetSigungu = rest.join(' ')
  if (targetSido === NATIONWIDE) return true
  if (targetSido !== user.sido) return false
  if (!targetSigungu) return true
  if (!user.sigungu) return null
  return targetSigungu === user.sigungu
}

/** 여러 결과 중 하나라도 맞으면 pass, 모두 아니면 fail, 맞는 건 없고 모르는 게 있으면 unknown */
function anyOf(results: (boolean | null)[]): Status {
  if (results.some((r) => r === true)) return 'pass'
  if (results.some((r) => r === null)) return 'unknown'
  return 'fail'
}

function fromBoolean(ok: boolean | null): Status {
  return ok === null ? 'unknown' : ok ? 'pass' : 'fail'
}

function negate(status: Status): Status {
  return status === 'pass' ? 'fail' : status === 'fail' ? 'pass' : 'unknown'
}

function evaluateRegion(rule: EligibilityRule, region: RegionValue | null): Status {
  if (!region) return 'unknown'
  switch (rule.op) {
    case 'exists':
      // 값이 있으면 있는 대로 판정, 없으면 위에서 unknown
      return rule.value ? 'pass' : 'fail'
    case 'eq':
      return fromBoolean(regionMatches(String(rule.value), region))
    case 'neq':
      return negate(fromBoolean(regionMatches(String(rule.value), region)))
    case 'in':
      return anyOf(rule.value.map((v) => regionMatches(String(v), region)))
    case 'gte':
    case 'lte':
      // 지역은 크기를 비교할 수 없다 → 잘못 만든 조건이므로 판정하지 않는다
      return 'unknown'
  }
}

function evaluateScalar(rule: EligibilityRule, value: RuleScalar | null): Status {
  if (value === null) return 'unknown'
  switch (rule.op) {
    case 'exists':
      return rule.value ? 'pass' : 'fail'
    case 'eq':
      return value === rule.value ? 'pass' : 'fail'
    case 'neq':
      return value !== rule.value ? 'pass' : 'fail'
    case 'in':
      return rule.value.includes(value) ? 'pass' : 'fail'
    case 'gte':
      return typeof value === 'number' ? (value >= rule.value ? 'pass' : 'fail') : 'unknown'
    case 'lte':
      return typeof value === 'number' ? (value <= rule.value ? 'pass' : 'fail') : 'unknown'
  }
}

/**
 * 자격 조건 하나를 판정한다.
 * - 'enrolledPrograms.yellowUmbrella' 같은 점 표기 필드도 읽는다
 * - 폐업 예정인 사용자에게 '폐업 완료' 조건은 afterClosure (폐업하면 만족)
 * - exists: 값이 있으면 value(true: 있어야 함 / false: 없어야 함)대로, 값이 없으면 unknown
 *   (사용자가 답하지 않은 것과 정말 없는 것을 구분할 수 없으므로)
 * @param today 오늘 (YYYY-MM-DD). 주면 개업일로 운영 기간을 오늘 기준으로 다시 계산한다
 */
export function evaluateRule(
  rule: EligibilityRule,
  diagnosis: Diagnosis,
  extraInfo: SupportExtraInfo = {},
  today?: string,
): RuleResult {
  if (rule.field === 'region') {
    const region = readRegion(diagnosis, extraInfo)
    return {
      ruleId: rule.id,
      label: rule.label,
      status: evaluateRegion(rule, region),
      userValue: region ? formatRegion(region) : null,
    }
  }
  const value = readFieldValue(rule.field, diagnosis, extraInfo, today)
  const status = value === 'planned' && requiresClosedOnly(rule) ? 'afterClosure' : evaluateScalar(rule, value)
  return { ruleId: rule.id, label: rule.label, status, userValue: value }
}
