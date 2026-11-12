/**
 * 모든 기능이 함께 쓰는 "폐업 진단 정보" 타입.
 * - 값은 영문 코드로 저장하고, 화면에 보일 한국어 문구는 labels.ts의 라벨 맵을 쓴다.
 * - 필드를 추가·변경할 때는 SHARED_CHANGES.md에 기록하고 팀원과 공유한다.
 */

/** 업종 */
export type Industry = 'restaurant' | 'beauty' | 'retail' | 'online' | 'other'

/** 사업자 유형 (개인/법인) */
export type BusinessType = 'individual' | 'corporation'

/** 과세 유형 (일반과세자/간이과세자/면세사업자). 모르면 null */
export type TaxType = 'general' | 'simplified' | 'exempt'

/** 폐업 이후 계획 (재취업/재창업/미정) */
export type AfterPlan = 'reemployment' | 'restartup' | 'undecided'

/** 가입 중인 제도 */
export interface EnrolledPrograms {
  /** 노란우산공제 */
  yellowUmbrella: boolean
  /** 자영업자 고용보험 */
  selfEmployedInsurance: boolean
}

/** 계약서에 해지 통보 기간이 없을 때 쓰는 기본값 (개월) */
export const DEFAULT_LEASE_NOTICE_MONTHS = 2

export interface Diagnosis {
  /** 업종 */
  industry: Industry
  /** 허가·신고 업종 여부. 기본값은 inferLicensedIndustry(industry)로 계산한다 */
  isLicensedIndustry: boolean
  /** 사업자 유형 */
  businessType: BusinessType
  /** 과세 유형. 모르면 null */
  taxType: TaxType | null
  /** 사업자등록번호 (예: 123-45-67890) */
  businessNumber?: string
  /** 폐업 예정일 (YYYY-MM-DD) */
  closureDate: string
  /** 사업장 임차(임대 계약) 여부 */
  isLeased: boolean
  /** 임대 계약 만료일 (YYYY-MM-DD) */
  leaseEndDate?: string
  /** 계약서상 해지 통보 기간 (개월, 기본값 DEFAULT_LEASE_NOTICE_MONTHS) */
  leaseNoticeMonths: number
  /** 사업 운영 기간 (년) */
  operatingYears: number
  /** 직원 수 (0이면 직원 없음) */
  employeeCount: number
  /** 가입 중인 제도 */
  enrolledPrograms: EnrolledPrograms
  /** 폐업 이후 계획 */
  afterPlan: AfterPlan
}
