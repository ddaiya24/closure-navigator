import type {
  AfterPlan,
  Answer,
  BusinessLoan,
  BusinessType,
  ClosureStatus,
  ContractKind,
  Industry,
  StoreType,
  TaxType,
} from './types'

/** 화면 표시용 한국어 라벨 */

export const INDUSTRY_LABELS: Record<Industry, string> = {
  restaurant: '식당·카페',
  beauty: '미용실',
  retail: '소매점',
  online: '온라인판매',
  service: '서비스',
  other: '기타',
}

export const BUSINESS_TYPE_LABELS: Record<BusinessType, string> = {
  individual: '개인',
  corporation: '법인',
}

export const TAX_TYPE_LABELS: Record<TaxType, string> = {
  general: '일반과세자',
  simplified: '간이과세자',
  exempt: '면세사업자',
}

export const AFTER_PLAN_LABELS: Record<AfterPlan, string> = {
  reemployment: '재취업',
  restartup: '재창업',
  undecided: '미정',
}

/** 과세 유형을 모를 때 (taxType: null) */
export const TAX_TYPE_UNKNOWN_LABEL = '모름'

export const ANSWER_LABELS: Record<Answer, string> = {
  yes: '예',
  no: '아니오',
  unknown: '모름',
}

export const STORE_TYPE_LABELS: Record<StoreType, string> = {
  store: '점포',
  nonStore: '무점포·온라인',
}

export const CLOSURE_STATUS_LABELS: Record<ClosureStatus, string> = {
  considering: '폐업 고민 중',
  decided: '폐업 결정함',
  reported: '이미 폐업 신고함',
}

/** 임대 여부 (isLeased: true / false) */
export const LEASE_LABELS = { leased: '임차', owned: '자가' } as const

/** 직원 유무 (hasEmployees: true / false) */
export const EMPLOYEE_LABELS = { yes: '있음', no: '없음' } as const

export const BUSINESS_LOAN_LABELS: Record<BusinessLoan, string> = {
  none: '없음',
  policy: '정책자금',
  bank: '은행',
  unknown: '모름',
}

export const CONTRACT_LABELS: Record<ContractKind, string> = {
  cardTerminal: '카드단말기',
  rental: '렌탈',
  deliveryApp: '배달앱',
  telecom: '인터넷·전화',
  insurance: '보험',
  franchise: '프랜차이즈',
  other: '기타',
}

/** 시·도 (사업장 소재지 선택용) */
export const SIDO_NAMES = [
  '서울특별시',
  '부산광역시',
  '대구광역시',
  '인천광역시',
  '광주광역시',
  '대전광역시',
  '울산광역시',
  '세종특별자치시',
  '경기도',
  '강원특별자치도',
  '충청북도',
  '충청남도',
  '전북특별자치도',
  '전라남도',
  '경상북도',
  '경상남도',
  '제주특별자치도',
] as const

/** 선택 목록용 업종 순서 */
export const INDUSTRIES = Object.keys(INDUSTRY_LABELS) as Industry[]
