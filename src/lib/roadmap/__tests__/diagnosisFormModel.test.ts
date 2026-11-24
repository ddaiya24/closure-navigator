import { describe, expect, it } from 'vitest'
import { createMockDiagnosis } from '@/lib/shared/diagnosis/mockDiagnosis'
import {
  emptyFormValues,
  firstInvalidStep,
  fullYearsBetween,
  getVisibility,
  pyeongToM2,
  toDiagnosis,
  toFormValues,
  validateAll,
  validateStep,
  type DiagnosisFormValues,
} from '../logic/diagnosisFormModel'

const TODAY = '2026-11-12'

/** 점포·임차·직원 있음 */
function storeLeasedWithStaff(): DiagnosisFormValues {
  return {
    ...emptyFormValues(),
    businessName: '  마포국수  ',
    industry: 'restaurant',
    businessType: 'individual',
    taxType: 'simplified',
    sido: '서울특별시',
    sigungu: '마포구',
    openingDate: '2020-03-15',
    storeType: 'store',
    closureStatus: 'decided',
    closureDate: '2027-02-26',
    lease: 'leased',
    leaseEndDate: '2027-06-30',
    leaseNoticeMonths: '3',
    area: '20',
    areaUnit: 'pyeong',
    employees: 'yes',
    employeeCount: '3',
    businessLoan: 'policy',
    contractsToClose: ['cardTerminal', 'deliveryApp'],
    yellowUmbrella: 'unknown',
    selfEmployedInsurance: 'yes',
    insuranceMonths: '18',
    afterPlan: 'restartup',
  }
}

/** 무점포·직원 없음 */
function nonStoreNoStaff(): DiagnosisFormValues {
  return {
    ...emptyFormValues(),
    industry: 'online',
    businessType: 'individual',
    storeType: 'nonStore',
    closureStatus: 'considering',
    closureDateUndecided: true,
    employees: 'no',
  }
}

describe('조건부 질문', () => {
  it('점포·임차·직원 있음·고용보험 예: 모든 조건부 질문이 보인다', () => {
    expect(getVisibility(storeLeasedWithStaff())).toEqual({
      showLease: true,
      showLeaseDetails: true,
      showEmployeeCount: true,
      showInsuranceMonths: true,
    })
  })

  it('무점포·직원 없음: 임대 질문과 직원 수가 숨겨진다', () => {
    expect(getVisibility(nonStoreNoStaff())).toEqual({
      showLease: false,
      showLeaseDetails: false,
      showEmployeeCount: false,
      showInsuranceMonths: false,
    })
  })

  it('자가면 계약 만료일·면적이 숨겨지고, 사업장 형태를 안 골랐으면 임대 질문은 보인다', () => {
    expect(getVisibility({ ...storeLeasedWithStaff(), lease: 'owned' }).showLeaseDetails).toBe(false)
    expect(getVisibility({ ...storeLeasedWithStaff(), storeType: '' }).showLease).toBe(true)
  })
})

describe('필수 항목 검사', () => {
  it('해지 통보 기간은 임차일 때만 1~12개월 정수로 검사한다', () => {
    const errorOf = (v: Partial<DiagnosisFormValues>) => validateStep({ ...storeLeasedWithStaff(), ...v }, 1).leaseNoticeMonths
    expect(errorOf({ leaseNoticeMonths: '' })).toBeUndefined()
    expect(errorOf({ leaseNoticeMonths: '1' })).toBeUndefined()
    expect(errorOf({ leaseNoticeMonths: '12' })).toBeUndefined()
    for (const bad of ['0', '13', '1.5', '-2']) expect(errorOf({ leaseNoticeMonths: bad }), bad).toBeDefined()
    expect(errorOf({ lease: 'owned', leaseNoticeMonths: '99' })).toBeUndefined()
  })

  it('빈 폼은 1단계 필수 4개가 걸린다', () => {
    expect(Object.keys(validateStep(emptyFormValues(), 0)).sort()).toEqual(
      ['businessType', 'closureDate', 'closureStatus', 'industry'].sort(),
    )
  })

  it("폐업 예정일은 날짜를 넣거나 '아직 미정'을 고르면 통과", () => {
    const base = { ...storeLeasedWithStaff(), closureDate: '' }
    expect(validateStep(base, 0).closureDate).toBeTruthy()
    expect(validateStep({ ...base, closureDateUndecided: true }, 0).closureDate).toBeUndefined()
  })

  it('2단계: 점포면 임대 여부 필수, 무점포면 필수 아님. 직원 유무는 항상 필수', () => {
    expect(validateStep({ ...storeLeasedWithStaff(), lease: '', employees: '' }, 1)).toMatchObject({
      lease: expect.any(String),
      employees: expect.any(String),
    })
    expect(validateStep({ ...nonStoreNoStaff(), employees: '' }, 1)).toEqual({ employees: expect.any(String) })
  })

  it('필수가 아닌 항목은 비워도 통과하고, 형식만 검사한다', () => {
    const minimal = { ...nonStoreNoStaff() }
    expect(validateAll(minimal)).toEqual({})
    expect(validateStep({ ...storeLeasedWithStaff(), employeeCount: '' }, 1)).toEqual({})
    expect(validateStep({ ...storeLeasedWithStaff(), employeeCount: '0' }, 1).employeeCount).toBeTruthy()
    expect(validateStep({ ...storeLeasedWithStaff(), insuranceMonths: '-1' }, 2).insuranceMonths).toBeTruthy()
  })

  it('오류가 있는 첫 단계를 알려 준다', () => {
    expect(firstInvalidStep({ ...storeLeasedWithStaff(), employees: '' })).toBe(1)
    expect(firstInvalidStep(storeLeasedWithStaff())).toBe(-1)
  })
})

describe('저장할 진단 정보로 바꾸기', () => {
  it('점포·임차·직원 있음', () => {
    const d = toDiagnosis(storeLeasedWithStaff(), null, TODAY)
    expect(d).toMatchObject({
      businessName: '마포국수',
      industry: 'restaurant',
      isLicensedIndustry: true,
      taxType: 'simplified',
      location: { sido: '서울특별시', sigungu: '마포구' },
      openingDate: '2020-03-15',
      operatingYears: 6,
      storeType: 'store',
      closureStatus: 'decided',
      closureDate: '2027-02-26',
      isLeased: true,
      leaseEndDate: '2027-06-30',
      storeAreaM2: 66.12, // 20평
      leaseNoticeMonths: 3,
      hasEmployees: true,
      employeeCount: 3,
      businessLoan: 'policy',
      contractsToClose: ['cardTerminal', 'deliveryApp'],
      enrollmentAnswers: { yellowUmbrella: 'unknown', selfEmployedInsurance: 'yes' },
      enrolledPrograms: { yellowUmbrella: false, selfEmployedInsurance: true },
      selfEmployedInsuranceMonths: 18,
      afterPlan: 'restartup',
    })
  })

  it("'모름'은 '아니오'와 다르게 저장된다", () => {
    const unknown = toDiagnosis({ ...storeLeasedWithStaff(), yellowUmbrella: 'unknown' }, null, TODAY)
    const no = toDiagnosis({ ...storeLeasedWithStaff(), yellowUmbrella: 'no' }, null, TODAY)
    expect(unknown.enrollmentAnswers?.yellowUmbrella).toBe('unknown')
    expect(no.enrollmentAnswers?.yellowUmbrella).toBe('no')
  })

  it('무점포·직원 없음: 숨겨진 값은 저장하지 않고, 미정이면 임시 날짜', () => {
    const d = toDiagnosis(nonStoreNoStaff(), null, TODAY)
    expect(d).toMatchObject({
      storeType: 'nonStore',
      isLeased: false,
      hasEmployees: false,
      employeeCount: 0,
      closureDateUndecided: true,
      closureDate: '2027-02-12', // 오늘 + 3개월
      taxType: null,
      afterPlan: 'undecided',
    })
    for (const key of ['leaseEndDate', 'storeAreaM2', 'selfEmployedInsuranceMonths', 'enrollmentAnswers', 'businessLoan'])
      expect(d, key).not.toHaveProperty(key)
  })

  it('자가로 바꾸면 계약 만료일·면적이 저장되지 않는다', () => {
    const d = toDiagnosis({ ...storeLeasedWithStaff(), lease: 'owned' }, null, TODAY)
    expect(d.isLeased).toBe(false)
    expect(d).not.toHaveProperty('leaseEndDate')
    expect(d).not.toHaveProperty('storeAreaM2')
  })

  it('직원 없음으로 바꾸면 입력해 둔 직원 수를 저장하지 않는다', () => {
    const d = toDiagnosis({ ...storeLeasedWithStaff(), employees: 'no', employeeCount: '3' }, null, TODAY)
    expect(d.employeeCount).toBe(0)
    expect(d.hasEmployees).toBe(false)
  })

  it('해지 통보 기간: 비우면 기본 2개월, 임차가 아니면 입력값 대신 이전 값', () => {
    expect(toDiagnosis({ ...storeLeasedWithStaff(), leaseNoticeMonths: '' }, null, TODAY).leaseNoticeMonths).toBe(2)
    const previous = { ...createMockDiagnosis(TODAY), leaseNoticeMonths: 4 }
    expect(toDiagnosis({ ...storeLeasedWithStaff(), leaseNoticeMonths: '' }, previous, TODAY).leaseNoticeMonths).toBe(4)
    expect(toDiagnosis({ ...storeLeasedWithStaff(), lease: 'owned', leaseNoticeMonths: '6' }, previous, TODAY).leaseNoticeMonths).toBe(4)
  })

  it('중소기업 사업주 산재보험: 예/아니오/모름을 저장하고, 고르지 않으면 답을 남기지 않는다', () => {
    const yes = toDiagnosis({ ...storeLeasedWithStaff(), industrialAccidentInsurance: 'yes' }, null, TODAY)
    expect(yes.enrollmentAnswers?.industrialAccidentInsurance).toBe('yes')
    expect(yes.enrolledPrograms.industrialAccidentInsurance).toBe(true)
    const unknown = toDiagnosis({ ...storeLeasedWithStaff(), industrialAccidentInsurance: 'unknown' }, null, TODAY)
    expect(unknown.enrollmentAnswers?.industrialAccidentInsurance).toBe('unknown')
    expect(unknown.enrolledPrograms.industrialAccidentInsurance).toBe(false)
    const blank = toDiagnosis(storeLeasedWithStaff(), null, TODAY)
    expect(blank.enrollmentAnswers).not.toHaveProperty('industrialAccidentInsurance')
  })

  it('고용보험을 아니오로 바꾸면 가입 기간을 저장하지 않는다', () => {
    const d = toDiagnosis({ ...storeLeasedWithStaff(), selfEmployedInsurance: 'no' }, null, TODAY)
    expect(d).not.toHaveProperty('selfEmployedInsuranceMonths')
  })
})

describe('기존 진단 정보 수정', () => {
  const previous = { ...createMockDiagnosis(TODAY), leaseNoticeMonths: 3, isLicensedIndustry: false }

  it('저장된 값으로 폼을 채운다', () => {
    const values = toFormValues(previous)
    expect(values).toMatchObject({
      industry: 'restaurant',
      storeType: 'store',
      lease: 'leased',
      leaseEndDate: previous.leaseEndDate,
      leaseNoticeMonths: '3',
      area: '66',
      areaUnit: 'm2',
      employees: 'yes',
      employeeCount: '2',
      yellowUmbrella: 'yes',
      selfEmployedInsurance: 'no',
    })
  })

  it('예전 형식(새 필드 없음) 데이터도 채운다: 가입 여부 true/false → 예/아니오', () => {
    const legacy = createMockDiagnosis(TODAY)
    delete legacy.enrollmentAnswers
    delete legacy.hasEmployees
    expect(toFormValues(legacy)).toMatchObject({ yellowUmbrella: 'yes', selfEmployedInsurance: 'no', employees: 'yes' })
  })

  it('산재보험 질문이 생기기 전 데이터는 빈칸으로 채우고, 저장된 답은 그대로 채운다', () => {
    expect(toFormValues(createMockDiagnosis(TODAY)).industrialAccidentInsurance).toBe('')
    const answered = toDiagnosis({ ...toFormValues(previous), industrialAccidentInsurance: 'no' }, previous, TODAY)
    expect(toFormValues(answered).industrialAccidentInsurance).toBe('no')
  })

  it('그대로 다시 저장하면 폼이 다루지 않는 필드(사업자등록번호)와 해지 통보 기간이 보존된다', () => {
    const saved = toDiagnosis(toFormValues(previous), previous, TODAY)
    expect(saved.businessNumber).toBe(previous.businessNumber)
    expect(saved.leaseNoticeMonths).toBe(3)
    expect(saved.isLicensedIndustry).toBe(false) // 업종이 그대로면 사용자가 바꿔 둔 값 유지
    expect(saved.closureDate).toBe(previous.closureDate)
  })

  it('업종을 바꾸면 허가·신고 업종 여부를 새로 계산한다', () => {
    const saved = toDiagnosis({ ...toFormValues(previous), industry: 'beauty' }, previous, TODAY)
    expect(saved.isLicensedIndustry).toBe(true)
  })

  it('미정 상태로 다시 저장해도 임시 날짜가 바뀌지 않는다', () => {
    const first = toDiagnosis(nonStoreNoStaff(), null, TODAY)
    const again = toDiagnosis(toFormValues(first), first, '2026-12-20')
    expect(again.closureDate).toBe(first.closureDate)
  })
})

describe('보조 계산', () => {
  it('평 → ㎡', () => {
    expect(pyeongToM2(1)).toBe(3.31)
    expect(pyeongToM2(30)).toBe(99.17)
  })

  it('개업일부터 꽉 찬 햇수', () => {
    expect(fullYearsBetween('2020-11-12', '2026-11-12')).toBe(6)
    expect(fullYearsBetween('2020-11-13', '2026-11-12')).toBe(5)
    expect(fullYearsBetween('2026-12-01', '2026-11-12')).toBe(0)
  })
})
