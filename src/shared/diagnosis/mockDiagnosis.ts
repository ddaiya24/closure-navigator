import { addMonths, todayString } from '../deadline'
import { inferLicensedIndustry } from './industry'
import type { Diagnosis } from './types'

/**
 * 개발·테스트용 예시 진단 정보.
 * 직원 2명인 식당, 임대 중, 폐업 예정일은 기준일로부터 3개월 뒤.
 * 테스트에서는 기준일을 넣어 결과를 고정한다: createMockDiagnosis('2026-11-12')
 */
export function createMockDiagnosis(today: string = todayString()): Diagnosis {
  return {
    industry: 'restaurant',
    isLicensedIndustry: inferLicensedIndustry('restaurant'),
    businessType: 'individual',
    taxType: 'general',
    businessNumber: '123-45-67890',
    closureDate: addMonths(today, 3),
    isLeased: true,
    leaseEndDate: addMonths(today, 8),
    leaseNoticeMonths: 2,
    operatingYears: 4,
    employeeCount: 2,
    enrolledPrograms: { yellowUmbrella: true, selfEmployedInsurance: false },
    afterPlan: 'reemployment',
    businessName: '예시식당',
    location: { sido: '서울특별시', sigungu: '마포구' },
    storeType: 'store',
    closureStatus: 'decided',
    storeAreaM2: 66,
    hasEmployees: true,
    businessLoan: 'policy',
    contractsToClose: ['cardTerminal', 'deliveryApp', 'telecom'],
    enrollmentAnswers: { yellowUmbrella: 'yes', selfEmployedInsurance: 'no' },
  }
}

/** 오늘 기준 예시 데이터 (모듈을 불러온 시점에 한 번 계산) */
export const mockDiagnosis: Diagnosis = createMockDiagnosis()
