/**
 * 모든 기능이 함께 쓰는 "폐업 진단 정보" 타입.
 * - 값은 영문 코드로 저장하고, 화면에 보일 한국어 문구는 labels.ts의 라벨 맵을 쓴다.
 * - 필드를 추가·변경할 때는 SHARED_CHANGES.md에 기록하고 팀원과 공유한다.
 */

/** 업종 */
export type Industry = 'restaurant' | 'beauty' | 'retail' | 'online' | 'service' | 'other'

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
  /** 중소기업 사업주 산재보험 (2026-11-18 추가, 예전 데이터에는 없다 → 없으면 미가입으로 본다) */
  industrialAccidentInsurance?: boolean
}

/** 예 / 아니오 / 모름. '모름'은 '아니오'와 다르다 (지원제도 매칭에서 '확인 필요'로 쓴다) */
export type Answer = 'yes' | 'no' | 'unknown'

/** 사업장 형태 (점포 / 무점포·온라인) */
export type StoreType = 'store' | 'nonStore'

/** 현재 상태 (폐업 고민 중 / 폐업 결정함 / 이미 폐업 신고함) */
export type ClosureStatus = 'considering' | 'decided' | 'reported'

/** 사업용 대출 (없음 / 정책자금 / 은행 / 모름) */
export type BusinessLoan = 'none' | 'policy' | 'bank' | 'unknown'

/** 정리할 계약 종류 */
export type ContractKind = 'cardTerminal' | 'rental' | 'deliveryApp' | 'telecom' | 'insurance' | 'franchise' | 'other'

/** 가입 여부 응답 (예/아니오/모름). 답하지 않은 항목은 없다 */
export interface EnrollmentAnswers {
  yellowUmbrella?: Answer
  selfEmployedInsurance?: Answer
  industrialAccidentInsurance?: Answer
}

/** 사업장 소재지 */
export interface BusinessLocation {
  /** 시·도 (예: '서울특별시') */
  sido?: string
  /** 시·군·구 (예: '마포구') */
  sigungu?: string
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

  /* ───── 2026-11-12 추가 (상황 진단 입력 폼). 모두 선택 필드라 예전 저장값도 그대로 읽힌다 ───── */

  /** 상호명 */
  businessName?: string
  /** 사업장 소재지 */
  location?: BusinessLocation
  /** 개업일 (YYYY-MM-DD). 있으면 operatingYears는 이 값으로 계산한다 */
  openingDate?: string
  /** 사업장 형태. 없으면 점포로 본다 (예전 데이터 호환) */
  storeType?: StoreType
  /** 현재 상태 */
  closureStatus?: ClosureStatus
  /** 폐업 예정일이 아직 미정이라 closureDate에 임시 날짜를 넣었는지 */
  closureDateUndecided?: boolean
  /** 매장 전용면적 (㎡). 임차 중일 때만 */
  storeAreaM2?: number
  /** 직원 유무. 없으면 employeeCount > 0으로 판단한다 (예전 데이터 호환) — hasEmployees(d) 사용 */
  hasEmployees?: boolean
  /** 사업용 대출 */
  businessLoan?: BusinessLoan
  /** 정리할 계약 */
  contractsToClose?: ContractKind[]
  /** 가입 여부 응답 (모름 포함). enrolledPrograms는 '예'일 때만 true로 함께 채운다 */
  enrollmentAnswers?: EnrollmentAnswers
  /** 자영업자 고용보험 가입 기간 (개월). 가입 '예'일 때만 */
  selfEmployedInsuranceMonths?: number
}
