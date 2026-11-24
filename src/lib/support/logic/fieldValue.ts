/**
 * 자격 조건 필드의 사용자 값을 읽는다 (순수 함수, 브라우저 API 없음).
 *
 * - 값이 없거나 '모름'이면 null을 돌려준다. 판정에서 null은 항상 'unknown'이다 (절대 'fail'이 아니다).
 * - 추가 질문(SupportExtraInfo)에 답이 없으면 진단 정보의 같은 뜻의 값을 대신 쓴다.
 */
import { hasPhysicalStore, type Answer, type Diagnosis, type EnrolledPrograms } from '@/lib/shared/diagnosis'
import type { EligibilityField, RuleScalar, SupportClosureStatus, SupportExtraInfo } from '../data/types'

/** 1평 = 400/121 ㎡ (약 3.3058㎡) */
const M2_PER_PYEONG = 400 / 121

/** 사업장 소재지 (시·도는 있어야 비교할 수 있다) */
export interface RegionValue {
  sido: string
  sigungu?: string
}

/** 개업일부터 오늘까지 꽉 찬 햇수 (만 나이 계산과 같다) */
export function fullYearsBetween(from: string, to: string): number {
  const years = Number(to.slice(0, 4)) - Number(from.slice(0, 4)) - (to.slice(5) < from.slice(5) ? 1 : 0)
  return Math.max(0, years)
}

/**
 * 운영 기간(년).
 * - 개업일이 있고 오늘 날짜를 주면 오늘 기준으로 다시 계산한다 (저장된 값은 저장한 날 기준이라 시간이 지나면 틀린다)
 * - 개업일이 없고 0이면 진단 폼이 기본값으로 넣은 값이라 모르는 것으로 본다
 */
function readOperatingYears(d: Diagnosis, today?: string): number | null {
  if (d.openingDate && today) return fullYearsBetween(d.openingDate, today)
  if (!d.openingDate && d.operatingYears === 0) return null
  return d.operatingYears
}

/**
 * 가입 여부.
 * enrolledPrograms는 '아니오'와 '모름'을 모두 false로 저장하므로 enrollmentAnswers를 먼저 본다.
 * - 진단 폼으로 저장한 데이터(enrollmentAnswers 있음): 예 → true, 아니오 → false, 모름·무응답 → null
 * - 예전 데이터(enrollmentAnswers 없음): enrolledPrograms 값, 그것도 없으면 null
 */
function readEnrollment(d: Diagnosis, key: keyof EnrolledPrograms): boolean | null {
  if (d.enrollmentAnswers) {
    const answer: Answer | undefined = d.enrollmentAnswers[key]
    return answer === 'yes' ? true : answer === 'no' ? false : null
  }
  return d.enrolledPrograms[key] ?? null
}

/** 폐업 진행 상태: 추가 질문 → 진단 정보(이미 신고함 = 폐업 완료, 고민 중·결정함 = 폐업 예정) */
export function readClosureStatus(d: Diagnosis, extra: SupportExtraInfo): SupportClosureStatus | null {
  if (extra.closureStatus) return extra.closureStatus
  if (!d.closureStatus) return null
  return d.closureStatus === 'reported' ? 'closed' : 'planned'
}

/** 소재지: 추가 질문 → 진단 정보. 시·도를 모르면 null */
export function readRegion(d: Diagnosis, extra: SupportExtraInfo): RegionValue | null {
  const sido = extra.region?.sido?.trim() || d.location?.sido?.trim()
  if (!sido) return null
  // 시·군·구는 시·도와 같은 출처에서 가져온다 (출처가 섞이면 엉뚱한 조합이 된다)
  const sigungu = extra.region?.sido?.trim() ? extra.region.sigungu?.trim() : d.location?.sigungu?.trim()
  return sigungu ? { sido, sigungu } : { sido }
}

/** 소재지를 '시·도 시·군·구' 문자열로 (표시용) */
export function formatRegion(region: RegionValue): string {
  return region.sigungu ? `${region.sido} ${region.sigungu}` : region.sido
}

/** 전용면적(평): 추가 질문 → 진단 정보의 ㎡를 평으로 (소수 둘째 자리) */
function readStoreAreaPyeong(d: Diagnosis, extra: SupportExtraInfo): number | null {
  if (extra.storeAreaPyeong !== undefined) return extra.storeAreaPyeong
  if (d.storeAreaM2 === undefined) return null
  return Math.round((d.storeAreaM2 / M2_PER_PYEONG) * 100) / 100
}

/**
 * 지역을 뺀 필드의 사용자 값. 없거나 모르면 null.
 * 지역은 '시·도'와 '시·도 시·군·구'를 함께 비교해야 해서 readRegion으로 따로 읽는다.
 */
export function readFieldValue(
  field: Exclude<EligibilityField, 'region'>,
  d: Diagnosis,
  extra: SupportExtraInfo,
  today?: string,
): RuleScalar | null {
  switch (field) {
    case 'industry':
      return d.industry
    case 'businessType':
      return d.businessType
    case 'taxType':
      return d.taxType
    case 'isLicensedIndustry':
      return d.isLicensedIndustry
    case 'operatingYears':
      return readOperatingYears(d, today)
    case 'isLeased':
      return d.isLeased
    case 'storeType':
      return hasPhysicalStore(d) ? 'store' : 'nonStore'
    case 'employeeCount':
      return d.employeeCount
    case 'businessLoan':
      return d.businessLoan && d.businessLoan !== 'unknown' ? d.businessLoan : null
    case 'afterPlan':
      return d.afterPlan
    case 'enrolledPrograms.yellowUmbrella':
      return readEnrollment(d, 'yellowUmbrella')
    case 'enrolledPrograms.selfEmployedInsurance':
      return readEnrollment(d, 'selfEmployedInsurance')
    case 'enrolledPrograms.industrialAccidentInsurance':
      return readEnrollment(d, 'industrialAccidentInsurance')
    case 'storeAreaPyeong':
      return readStoreAreaPyeong(d, extra)
    case 'annualSales':
      return extra.annualSales ?? null
    case 'closureStatus':
      return readClosureStatus(d, extra)
  }
}
