import type { Diagnosis } from '../diagnosis'

/**
 * 마감일 계산 규칙 (공용).
 * 실제 계산 함수는 다음 단계에서 이 폴더에 만든다.
 */

/**
 * 기준일
 * - closureDate : 폐업 예정일
 * - retireDate  : 직원 퇴직일 (별도 입력이 없으므로 폐업 예정일과 같다고 본다)
 * - leaseEndDate: 임대 계약 만료일 (진단에 없으면 계산할 수 없다)
 */
export type DeadlineBase = 'closureDate' | 'retireDate' | 'leaseEndDate'

/**
 * 계산 방식
 * - offsetDays  : 기준일 + value일 (음수면 그 전)
 * - offsetMonths: 기준일 + value개월 (그 달에 같은 날이 없으면 말일)
 * - nextMonthDay: 기준일이 속한 달의 다음 달 value일 (예: 부가세 확정신고 25일)
 * - nextYearMay : 기준일 다음 해 5월 value일 (예: 종합소득세 31일)
 */
export type DeadlineKind = 'offsetDays' | 'offsetMonths' | 'nextMonthDay' | 'nextYearMay'

/**
 * 마감일이 주말·공휴일일 때 옮기는 방향
 * - forward : 다음 영업일로 미룬다 (법정 신고 마감: 부가세, 종합소득세 등)
 * - backward: 직전 영업일로 앞당긴다 ("최소 ○일 전까지" 해야 하는 일: 해고 예고 등)
 */
export type DeadlineShift = 'forward' | 'backward'

/** 진단 정보 중 숫자 필드 이름 (예: 'leaseNoticeMonths') */
export type NumericDiagnosisField = {
  [K in keyof Diagnosis]-?: Diagnosis[K] extends number ? K : never
}[keyof Diagnosis]

/**
 * value를 고정 숫자 대신 진단 정보에서 읽을 때 쓴다.
 * 예: 계약 만료일 - 해지 통보 기간 → { fromDiagnosis: 'leaseNoticeMonths', sign: -1 }
 */
export interface DiagnosisValue {
  fromDiagnosis: NumericDiagnosisField
  /** 1이면 그대로, -1이면 부호를 바꿔 쓴다 */
  sign: 1 | -1
}

export interface DeadlineRule {
  base: DeadlineBase
  kind: DeadlineKind
  value: number | DiagnosisValue
  shift: DeadlineShift
  /** true면 법정 기한이 아니라 권장 시점 (화면에서 "권장"으로 표시) */
  recommended?: boolean
}
