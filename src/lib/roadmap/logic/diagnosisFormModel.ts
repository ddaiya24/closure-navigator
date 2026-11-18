/**
 * 상황 진단 입력 폼의 규칙 (순수 함수).
 * 진단 화면을 다른 사람이 맡게 되면 DiagnosisForm.tsx·diagnosisForm.css와 이 파일만 옮기면 되도록,
 * 공용 진단 모듈(src/lib/shared/diagnosis)과 날짜 유틸(src/lib/shared/deadline)에만 의존한다. 로드맵 로직은 쓰지 않는다.
 */
import { addMonths } from '@/lib/shared/deadline'
import {
  DEFAULT_LEASE_NOTICE_MONTHS,
  inferLicensedIndustry,
  type AfterPlan,
  type Answer,
  type BusinessLoan,
  type BusinessType,
  type ClosureStatus,
  type ContractKind,
  type Diagnosis,
  type Industry,
  type StoreType,
  type TaxType,
} from '@/lib/shared/diagnosis'

/** 폼 입력값. 빈 문자열('')은 아직 고르지 않음 */
export interface DiagnosisFormValues {
  // ① 사업 기본 정보
  businessName: string
  industry: Industry | ''
  businessType: BusinessType | ''
  /** 'unknown' = 모름 (저장 시 taxType: null) */
  taxType: TaxType | 'unknown' | ''
  sido: string
  sigungu: string
  openingDate: string
  storeType: StoreType | ''
  closureStatus: ClosureStatus | ''
  closureDate: string
  closureDateUndecided: boolean
  // ② 임대·직원
  lease: 'leased' | 'owned' | ''
  leaseEndDate: string
  /** 계약서상 해지 통보 기간(개월). 비우면 기본값(DEFAULT_LEASE_NOTICE_MONTHS) */
  leaseNoticeMonths: string
  area: string
  areaUnit: 'm2' | 'pyeong'
  employees: 'yes' | 'no' | ''
  employeeCount: string
  businessLoan: BusinessLoan | ''
  contractsToClose: ContractKind[]
  // ③ 가입한 제도
  yellowUmbrella: Answer | ''
  selfEmployedInsurance: Answer | ''
  insuranceMonths: string
  /** 중소기업 사업주 산재보험 */
  industrialAccidentInsurance: Answer | ''
  // ④ 폐업 이후 계획
  afterPlan: AfterPlan | ''
}

export type FormField = keyof DiagnosisFormValues
export type FormErrors = Partial<Record<FormField, string>>

export const FORM_STEPS = [
  { id: 'basic', title: '사업 기본 정보' },
  { id: 'leaseStaff', title: '임대·직원' },
  { id: 'programs', title: '가입한 제도' },
  { id: 'after', title: '폐업 이후 계획' },
] as const

/** 폐업 예정일이 미정일 때 쓰는 임시 날짜: 오늘부터 3개월 뒤 */
export const UNDECIDED_CLOSURE_MONTHS = 3

/** 해지 통보 기간으로 받을 수 있는 최대 개월 수 */
export const MAX_LEASE_NOTICE_MONTHS = 12

/** 1평 = 400/121 ㎡ (약 3.3058㎡) */
const M2_PER_PYEONG = 400 / 121

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function emptyFormValues(): DiagnosisFormValues {
  return {
    businessName: '',
    industry: '',
    businessType: '',
    taxType: '',
    sido: '',
    sigungu: '',
    openingDate: '',
    storeType: '',
    closureStatus: '',
    closureDate: '',
    closureDateUndecided: false,
    lease: '',
    leaseEndDate: '',
    leaseNoticeMonths: '',
    area: '',
    areaUnit: 'm2',
    employees: '',
    employeeCount: '',
    businessLoan: '',
    contractsToClose: [],
    yellowUmbrella: '',
    selfEmployedInsurance: '',
    insuranceMonths: '',
    industrialAccidentInsurance: '',
    afterPlan: '',
  }
}

/** 평 → ㎡ (소수 둘째 자리까지) */
export function pyeongToM2(pyeong: number): number {
  return Math.round(pyeong * M2_PER_PYEONG * 100) / 100
}

/** 폐업 예정일 미정일 때의 임시 날짜 */
export function temporaryClosureDate(today: string): string {
  return addMonths(today, UNDECIDED_CLOSURE_MONTHS)
}

/** 만 나이처럼 꽉 찬 햇수 (개업일 → 오늘) */
export function fullYearsBetween(from: string, to: string): number {
  const years = Number(to.slice(0, 4)) - Number(from.slice(0, 4)) - (to.slice(5) < from.slice(5) ? 1 : 0)
  return Math.max(0, years)
}

/** 지금 입력값에서 보여줄 조건부 질문 */
export function getVisibility(values: DiagnosisFormValues) {
  const showLease = values.storeType !== 'nonStore'
  return {
    /** 임대 여부 (무점포면 숨김) */
    showLease,
    /** 계약 만료일·해지 통보 기간·전용면적 (임차일 때만) */
    showLeaseDetails: showLease && values.lease === 'leased',
    /** 직원 수 (직원 있음일 때만) */
    showEmployeeCount: values.employees === 'yes',
    /** 고용보험 가입 기간 (가입 '예'일 때만) */
    showInsuranceMonths: values.selfEmployedInsurance === 'yes',
  }
}

function isPositiveInteger(text: string): boolean {
  return /^\d+$/.test(text) && Number(text) > 0
}

/** 단계별 입력 검사. 필수: 업종, 사업자 유형, 현재 상태, 폐업 예정일, 임대 여부(점포일 때), 직원 유무 */
export function validateStep(values: DiagnosisFormValues, step: number): FormErrors {
  const errors: FormErrors = {}
  const visible = getVisibility(values)

  if (step === 0) {
    if (!values.industry) errors.industry = '업종을 선택해 주세요.'
    if (!values.businessType) errors.businessType = '사업자 유형을 선택해 주세요.'
    if (!values.closureStatus) errors.closureStatus = '현재 상태를 선택해 주세요.'
    if (!values.closureDateUndecided && !DATE_PATTERN.test(values.closureDate))
      errors.closureDate = "폐업 예정일을 입력하거나 '아직 미정'을 선택해 주세요."
  }

  if (step === 1) {
    if (visible.showLease && !values.lease) errors.lease = '임대 여부를 선택해 주세요.'
    if (!values.employees) errors.employees = '직원 유무를 선택해 주세요.'
    if (visible.showEmployeeCount && values.employeeCount && !isPositiveInteger(values.employeeCount))
      errors.employeeCount = '직원 수는 1 이상의 숫자로 입력해 주세요.'
    if (
      visible.showLeaseDetails &&
      values.leaseNoticeMonths &&
      !(isPositiveInteger(values.leaseNoticeMonths) && Number(values.leaseNoticeMonths) <= MAX_LEASE_NOTICE_MONTHS)
    )
      errors.leaseNoticeMonths = `해지 통보 기간은 1~${MAX_LEASE_NOTICE_MONTHS} 사이의 개월 수로 입력해 주세요.`
    if (visible.showLeaseDetails && values.area && !(Number(values.area) > 0))
      errors.area = '면적은 0보다 큰 숫자로 입력해 주세요.'
  }

  if (step === 2) {
    if (visible.showInsuranceMonths && values.insuranceMonths && !isPositiveInteger(values.insuranceMonths))
      errors.insuranceMonths = '가입 기간은 1 이상의 개월 수로 입력해 주세요.'
  }

  return errors
}

/** 모든 단계 검사 */
export function validateAll(values: DiagnosisFormValues): FormErrors {
  return FORM_STEPS.reduce<FormErrors>((all, _, step) => ({ ...all, ...validateStep(values, step) }), {})
}

/** 오류가 있는 첫 단계 (없으면 -1) */
export function firstInvalidStep(values: DiagnosisFormValues): number {
  return FORM_STEPS.findIndex((_, step) => Object.keys(validateStep(values, step)).length > 0)
}

/** 저장된 진단 정보로 폼을 채운다 (없으면 빈 폼) */
export function toFormValues(d: Diagnosis | null): DiagnosisFormValues {
  const empty = emptyFormValues()
  if (!d) return empty
  const answers = d.enrollmentAnswers
  // 예전 데이터에는 '모름'이 없다: true는 '예', false는 '아니오'로 읽는다
  const answerOf = (stored: Answer | undefined, legacy: boolean): Answer => stored ?? (legacy ? 'yes' : 'no')
  const employees = d.hasEmployees ?? d.employeeCount > 0

  return {
    ...empty,
    businessName: d.businessName ?? '',
    industry: d.industry,
    businessType: d.businessType,
    taxType: d.taxType ?? 'unknown',
    sido: d.location?.sido ?? '',
    sigungu: d.location?.sigungu ?? '',
    openingDate: d.openingDate ?? '',
    storeType: d.storeType ?? '',
    closureStatus: d.closureStatus ?? '',
    closureDate: d.closureDateUndecided ? '' : d.closureDate,
    closureDateUndecided: d.closureDateUndecided ?? false,
    lease: d.storeType === 'nonStore' ? '' : d.isLeased ? 'leased' : 'owned',
    leaseEndDate: d.leaseEndDate ?? '',
    leaseNoticeMonths: d.isLeased && d.storeType !== 'nonStore' ? String(d.leaseNoticeMonths) : '',
    area: d.storeAreaM2 !== undefined ? String(d.storeAreaM2) : '',
    employees: employees ? 'yes' : 'no',
    employeeCount: employees && d.employeeCount > 0 ? String(d.employeeCount) : '',
    businessLoan: d.businessLoan ?? '',
    contractsToClose: d.contractsToClose ?? [],
    yellowUmbrella: answerOf(answers?.yellowUmbrella, d.enrolledPrograms.yellowUmbrella),
    selfEmployedInsurance: answerOf(answers?.selfEmployedInsurance, d.enrolledPrograms.selfEmployedInsurance),
    insuranceMonths: d.selfEmployedInsuranceMonths !== undefined ? String(d.selfEmployedInsuranceMonths) : '',
    // 나중에 추가된 질문이라 예전 데이터에는 답이 없을 수 있다: 그때는 빈칸으로 둔다
    industrialAccidentInsurance:
      answers?.industrialAccidentInsurance ?? (d.enrolledPrograms.industrialAccidentInsurance ? 'yes' : ''),
    afterPlan: d.afterPlan,
  }
}

/** 폼이 직접 다루는 진단 필드. 저장할 때 이 필드들만 새로 쓰고 나머지는 이전 값을 보존한다 */
const FORM_MANAGED_KEYS = [
  'industry',
  'isLicensedIndustry',
  'businessType',
  'taxType',
  'closureDate',
  'isLeased',
  'leaseEndDate',
  'leaseNoticeMonths',
  'operatingYears',
  'employeeCount',
  'enrolledPrograms',
  'afterPlan',
  'businessName',
  'location',
  'openingDate',
  'storeType',
  'closureStatus',
  'closureDateUndecided',
  'storeAreaM2',
  'hasEmployees',
  'businessLoan',
  'contractsToClose',
  'enrollmentAnswers',
  'selfEmployedInsuranceMonths',
] as const satisfies readonly (keyof Diagnosis)[]

/**
 * 폼 입력값을 저장할 진단 정보로 바꾼다. validateAll을 통과한 값만 넘긴다.
 * - 숨겨진 조건부 질문의 값은 저장하지 않는다 (예: 자가로 바꾸면 계약 만료일·면적 제거)
 * - 폼이 다루지 않는 필드(사업자등록번호 등)는 이전 값을 그대로 둔다
 * - 해지 통보 기간은 필수 필드라 질문이 숨겨지거나 비어 있으면 이전 값(없으면 기본 2개월)을 쓴다
 */
export function toDiagnosis(values: DiagnosisFormValues, previous: Diagnosis | null, today: string): Diagnosis {
  if (!values.industry || !values.businessType) throw new Error('필수 항목이 비어 있습니다.')
  const visible = getVisibility(values)
  const leased = visible.showLease && values.lease === 'leased'
  const employees = values.employees === 'yes'

  // 이전 값 중 폼이 다루지 않는 필드만 남긴다
  const kept: Partial<Diagnosis> = { ...previous }
  for (const key of FORM_MANAGED_KEYS) delete kept[key]

  // 미정이면 임시 날짜. 이미 미정으로 저장된 날짜가 있으면 그대로 둔다 (수정할 때마다 바뀌지 않게)
  const closureDate = values.closureDateUndecided
    ? previous?.closureDateUndecided
      ? previous.closureDate
      : temporaryClosureDate(today)
    : values.closureDate

  const area = visible.showLeaseDetails && values.area ? Number(values.area) : undefined
  const location =
    values.sido || values.sigungu.trim()
      ? { ...(values.sido && { sido: values.sido }), ...(values.sigungu.trim() && { sigungu: values.sigungu.trim() }) }
      : undefined
  const enrollmentAnswers = {
    ...(values.yellowUmbrella && { yellowUmbrella: values.yellowUmbrella }),
    ...(values.selfEmployedInsurance && { selfEmployedInsurance: values.selfEmployedInsurance }),
    ...(values.industrialAccidentInsurance && { industrialAccidentInsurance: values.industrialAccidentInsurance }),
  }

  const diagnosis: Diagnosis = {
    ...kept,
    industry: values.industry,
    // 업종이 그대로면 사용자가 바꿔 둔 값을 존중하고, 바뀌면 새 업종 기준으로 다시 계산한다
    isLicensedIndustry:
      previous && previous.industry === values.industry ? previous.isLicensedIndustry : inferLicensedIndustry(values.industry),
    businessType: values.businessType,
    taxType: values.taxType === '' || values.taxType === 'unknown' ? null : values.taxType,
    closureDate,
    isLeased: leased,
    leaseNoticeMonths:
      visible.showLeaseDetails && values.leaseNoticeMonths
        ? Number(values.leaseNoticeMonths)
        : (previous?.leaseNoticeMonths ?? DEFAULT_LEASE_NOTICE_MONTHS),
    operatingYears: values.openingDate ? fullYearsBetween(values.openingDate, today) : (previous?.operatingYears ?? 0),
    employeeCount: employees && values.employeeCount ? Number(values.employeeCount) : 0,
    enrolledPrograms: {
      yellowUmbrella: values.yellowUmbrella === 'yes',
      selfEmployedInsurance: values.selfEmployedInsurance === 'yes',
      industrialAccidentInsurance: values.industrialAccidentInsurance === 'yes',
    },
    afterPlan: values.afterPlan || 'undecided',
    hasEmployees: employees,
  }

  // 선택 필드: 값이 있을 때만 넣는다
  if (values.businessName.trim()) diagnosis.businessName = values.businessName.trim()
  if (location) diagnosis.location = location
  if (values.openingDate) diagnosis.openingDate = values.openingDate
  if (values.storeType) diagnosis.storeType = values.storeType
  if (values.closureStatus) diagnosis.closureStatus = values.closureStatus
  if (values.closureDateUndecided) diagnosis.closureDateUndecided = true
  if (leased && values.leaseEndDate) diagnosis.leaseEndDate = values.leaseEndDate
  if (area !== undefined) diagnosis.storeAreaM2 = values.areaUnit === 'pyeong' ? pyeongToM2(area) : area
  if (values.businessLoan) diagnosis.businessLoan = values.businessLoan
  if (values.contractsToClose.length > 0) diagnosis.contractsToClose = [...values.contractsToClose]
  if (Object.keys(enrollmentAnswers).length > 0) diagnosis.enrollmentAnswers = enrollmentAnswers
  if (visible.showInsuranceMonths && values.insuranceMonths)
    diagnosis.selfEmployedInsuranceMonths = Number(values.insuranceMonths)

  return diagnosis
}
