import type { FinanceState } from '../services/financeStorage'
import type { DisposalItem, SubsidyRecord } from '../types/integrations'
import { createEmptyState } from '../data/defaults'

/**
 * 재무 계산 테스트용 고정 입력값 (2026-12-03: 화면의 '예시로 시작' 데모는 가상 사례 볕들카페로 바뀌어
 * data/demoData.ts → 여기로 옮김. 테스트 기대값이 이 숫자에 맞춰져 있으므로 값은 바꾸지 않는다)
 */
export function createDemoState(): FinanceState {
  const base = createEmptyState()
  return {
    ...base,
    isDemo: true,
    profile: {
      businessType: 'individual',
      taxType: 'general',
      industry: '카페 (데모)',
      closureDate: '2026-12-31',
      hasEmployees: true,
      isLeased: true,
    },
    inputs: {
      ...base.inputs,
      assets: {
        cash: 8_500_000,
        depositReturn: 20_000_000,
        equipmentSale: 6_000_000,
        inventorySale: 1_200_000,
        receivables: 800_000,
      },
      expenses: {
        loanRepayment: 15_000_000,
        demolition: 7_000_000,
        unpaidRent: 2_400_000,
        employeeSettlement: 3_800_000,
        contractPenalty: 1_500_000,
        otherExpense: 1_000_000,
        estimatedTax: 'unknown',
      },
      remainingLoan: 30_000_000,
    },
  }
}

/** 팀원 모듈 연동 확인용 샘플 (사진 인식 결과) */
export const SAMPLE_DISPOSAL_ITEMS: DisposalItem[] = [
  { itemId: 'eq-001', itemName: '에스프레소 머신', estimatedPrice: 3_500_000, actualSalePrice: 3_200_000, status: 'sold' },
  { itemId: 'eq-002', itemName: '제빙기', estimatedPrice: 900_000, actualSalePrice: null, status: 'listed' },
  { itemId: 'eq-003', itemName: '쇼케이스 냉장고', estimatedPrice: 1_200_000, actualSalePrice: null, status: 'pending' },
  { itemId: 'eq-004', itemName: '테이블·의자 세트', estimatedPrice: 600_000, actualSalePrice: null, status: 'reserved' },
  { itemId: 'eq-005', itemName: '노후 그라인더', estimatedPrice: 0, actualSalePrice: null, status: 'discarded' },
]

/** 팀원 모듈 연동 확인용 샘플 (지원제도 매칭 결과) — 가상의 제도명·금액 */
export const SAMPLE_SUBSIDIES: SubsidyRecord[] = [
  { programId: 'sp-001', programName: '점포 철거비 지원 (샘플)', expectedAmount: 2_500_000, status: 'approved', receivedAmount: null },
  { programId: 'sp-002', programName: '재기 교육 참여 수당 (샘플)', expectedAmount: 500_000, status: 'received', receivedAmount: 450_000 },
  { programId: 'sp-003', programName: '전직 장려 지원 (샘플)', expectedAmount: 1_000_000, status: 'eligible', receivedAmount: null },
]
