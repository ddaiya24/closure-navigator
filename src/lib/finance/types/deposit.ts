import type { ExpenseKey, LineStatus, MoneyInput } from './finance'

/** 보증금에서 공제하기로 한 항목 */
export type DepositDeductionKey = 'unpaidRent' | 'unpaidMaintenance' | 'restoration' | 'other'

/**
 * 보증금 입력 방식
 * - simple  : 기존 '반환받을 임대보증금' 단일 입력값(assets.depositReturn)을 그대로 사용
 * - detailed: 계약상 보증금 − 공제 예정액으로 계산한 예상 반환액을 사용
 */
export type DepositInputMode = 'simple' | 'detailed'

/** 보증금 공제 항목과 겹칠 수 있는 기존 폐업 지출 항목의 쌍 */
export type DepositOverlapId = 'rent' | 'restoration' | 'other'

/**
 * 중복 가능성에 대한 사용자 확인
 * - sameCost    : 지출 금액이 보증금에서 공제되는 비용과 같은 비용 → 보증금으로 충당되는 만큼 지출에서 제외
 * - separateCash: 보증금 공제와 별개로 현금으로 따로 지급하는 비용 → 지출 금액 그대로 계산
 * 값이 없으면 '미확인'이며, 중복 차감을 막기 위해 sameCost와 같이 계산하되 확인 요청을 표시한다.
 */
export type DepositOverlapDecision = 'sameCost' | 'separateCash'

/** 저장되는 보증금 정산 입력값 (모든 금액은 원 단위) */
export interface DepositSettlement {
  mode: DepositInputMode
  /** 계약상 임대보증금 */
  contractDeposit: MoneyInput
  /** 보증금에서 공제하기로 한 금액 */
  deductions: Record<DepositDeductionKey, MoneyInput>
  /** 기타 공제액 설명 */
  otherNote: string
  overlapDecisions: Partial<Record<DepositOverlapId, DepositOverlapDecision>>
}

export interface DepositDeductionLine {
  key: DepositDeductionKey
  label: string
  /** 계산에 반영된 금액. 미확정이면 null, 미입력은 0으로 반영 */
  amount: number | null
  status: LineStatus
  /** 이 공제 중 실제로 보증금에서 충당되는 금액 (보증금을 넘는 부분은 제외) */
  coveredByDeposit: number
}

export interface DepositSettlementResult {
  /** 계약상 보증금. 미입력·미확정이면 null */
  contractDeposit: number | null
  contractStatus: LineStatus
  deductions: DepositDeductionLine[]
  /** 총 공제액 (미확정 항목 제외) */
  totalDeduction: number
  /** 예상 반환 보증금 = max(0, 계약상 보증금 − 총 공제액). 계약상 보증금이 없으면 null */
  expectedReturn: number | null
  /** 총 공제액이 보증금을 넘는 금액 (추가 정산 가능 금액). 반환액에서 음수로 빼지 않는다 */
  excessDeduction: number
  /** 미확정으로 표시한 공제 항목이 있는지 (있으면 실제 반환액은 더 적을 수 있음) */
  hasUnknownDeduction: boolean
}

export interface DepositOverlap {
  id: DepositOverlapId
  expenseKey: ExpenseKey
  expenseLabel: string
  deductionLabel: string
  /** 폐업 지출에 입력된 금액 (사용자 입력값 그대로) */
  expenseAmount: number
  /** 보증금 공제 예정액 */
  deductionAmount: number
  /** 공제 예정액 중 보증금으로 실제 충당되는 금액 */
  coveredAmount: number
  decision: DepositOverlapDecision | null
  /** 중복 차감을 막기 위해 지출 계산에서 제외한 금액 */
  excludedFromExpense: number
}

export interface DepositSettlementSummary {
  result: DepositSettlementResult
  overlaps: DepositOverlap[]
}
