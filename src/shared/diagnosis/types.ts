/**
 * 모든 기능이 함께 쓰는 "폐업 진단 정보" 타입.
 * 필드를 추가·변경할 때는 SHARED_CHANGES.md에 기록하고 팀원과 공유한다.
 */

/** 사업자 유형 */
export type BusinessType = 'individual' | 'corporation'

/** 과세 유형 */
export type TaxType = 'general' | 'simplified' | 'exempt'

export interface Diagnosis {
  /** 사업자 유형 (개인/법인) */
  businessType: BusinessType
  /** 과세 유형 (일반/간이/면세) */
  taxType: TaxType
  /** 업종 (자유 입력 또는 업종 코드) */
  industry: string
  /** 폐업 예정일 (YYYY-MM-DD) */
  closureDate: string
  /** 직원 고용 여부 */
  hasEmployees: boolean
  /** 사업장 임차 여부 */
  isLeased: boolean
}
