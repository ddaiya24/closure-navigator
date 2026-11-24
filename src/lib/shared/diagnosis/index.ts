/**
 * 공용 진단 정보 모듈 공개 API — 다른 기능은 여기서 import 한다.
 * React 훅 useDiagnosis는 '@/components/shared/hooks/useDiagnosis'에 있다 (lib은 React에 의존하지 않는다).
 */
export type {
  AfterPlan,
  Answer,
  BusinessLoan,
  BusinessLocation,
  BusinessType,
  ClosureStatus,
  ContractKind,
  Diagnosis,
  EnrolledPrograms,
  EnrollmentAnswers,
  Industry,
  StoreType,
  TaxType,
} from './types'
export { DEFAULT_LEASE_NOTICE_MONTHS } from './types'
export {
  AFTER_PLAN_LABELS,
  ANSWER_LABELS,
  BUSINESS_LOAN_LABELS,
  BUSINESS_TYPE_LABELS,
  CLOSURE_STATUS_LABELS,
  CONTRACT_LABELS,
  EMPLOYEE_LABELS,
  INDUSTRIES,
  INDUSTRY_LABELS,
  LEASE_LABELS,
  SIDO_NAMES,
  STORE_TYPE_LABELS,
  TAX_TYPE_LABELS,
  TAX_TYPE_UNKNOWN_LABEL,
} from './labels'
export { hasEmployees, hasPhysicalStore } from './helpers'
export { inferLicensedIndustry } from './industry'
export {
  DIAGNOSIS_STORAGE_KEY,
  clearDiagnosis,
  getDiagnosis,
  saveDiagnosis,
  subscribeDiagnosis,
  updateDiagnosis,
} from './store'
export { createMockDiagnosis, mockDiagnosis } from './mockDiagnosis'
