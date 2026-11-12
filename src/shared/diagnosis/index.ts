/** 공용 진단 정보 모듈 공개 API — 다른 기능은 여기서 import 한다 */
export type { AfterPlan, BusinessType, Diagnosis, EnrolledPrograms, Industry, TaxType } from './types'
export { DEFAULT_LEASE_NOTICE_MONTHS } from './types'
export { AFTER_PLAN_LABELS, BUSINESS_TYPE_LABELS, INDUSTRIES, INDUSTRY_LABELS, TAX_TYPE_LABELS } from './labels'
export { inferLicensedIndustry } from './industry'
export {
  DIAGNOSIS_STORAGE_KEY,
  clearDiagnosis,
  getDiagnosis,
  saveDiagnosis,
  subscribeDiagnosis,
  updateDiagnosis,
} from './store'
export { useDiagnosis } from './useDiagnosis'
export { createMockDiagnosis, mockDiagnosis } from './mockDiagnosis'
