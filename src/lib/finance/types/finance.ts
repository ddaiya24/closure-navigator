import type { DepositSettlement, DepositSettlementSummary } from './deposit'
import type { LoanSettlement, LoanSettlementResult } from './loan'
import type { CashFlowSchedule } from './cashflow'

/**
 * 금액 입력값.
 * - number   : 사용자가 입력한 금액 (0원 포함)
 * - 'unknown': 사용자가 '미확정'으로 표시
 * - null     : 아직 입력하지 않음
 * 미입력(null)과 실제 0원(0)은 반드시 구분한다.
 */
export type MoneyInput = number | 'unknown' | null

export type BusinessType = 'individual' | 'corporation'
export type TaxType = 'general' | 'simplified' | 'exempt' | 'unknown'

export interface BusinessProfile {
  businessType: BusinessType
  taxType: TaxType
  industry: string
  /** YYYY-MM-DD, 미정이면 null */
  closureDate: string | null
  /** null = 아직 선택 안 함 */
  hasEmployees: boolean | null
  isLeased: boolean | null
}

/** 회수·보유 자금 항목 */
export type AssetKey = 'cash' | 'depositReturn' | 'equipmentSale' | 'inventorySale' | 'receivables'

/** 폐업 시 현금 지출·상환 항목 */
export type ExpenseKey =
  | 'loanRepayment'
  | 'demolition'
  | 'unpaidRent'
  | 'employeeSettlement'
  | 'contractPenalty'
  | 'otherExpense'
  | 'estimatedTax'

export type FinanceFieldKey = AssetKey | ExpenseKey | 'remainingLoan'

export interface FinanceInputs {
  assets: Record<AssetKey, MoneyInput>
  expenses: Record<ExpenseKey, MoneyInput>
  /** 폐업 후에도 남는 대출 잔액 — 현금 지출과 중복 계산하지 않고 별도 표시 */
  remainingLoan: MoneyInput
  /**
   * 실제 회수 완료액 (확장용).
   * 값이 있으면 해당 항목의 예상액 대신 사용한다 (중복 합산하지 않음).
   */
  actualRecovered: Partial<Record<AssetKey, number>>
  /** 집기 처분 수익을 직접 입력할지, 사진 인식 모듈 결과를 쓸지 */
  equipmentSource: 'manual' | 'photo'
  /**
   * 보증금 정산 상세 계산 (선택).
   * 없거나 mode가 'simple'이면 기존 assets.depositReturn 값을 그대로 사용한다 — 이전 저장 데이터 호환.
   */
  depositSettlement?: DepositSettlement
  /**
   * 대출 정산 상세 계산 (선택).
   * 없거나 mode가 'simple'이거나 등록된 대출이 없으면 기존 expenses.loanRepayment·remainingLoan 값을 그대로 사용한다.
   */
  loanSettlement?: LoanSettlement
  /**
   * 현금 이동 예정일 (선택). 금액·정산 방식과 분리해 '언제' 이동하는지만 저장한다.
   * 없으면 모든 항목이 '날짜 미확정'으로 표시된다.
   */
  cashFlow?: CashFlowSchedule
}

export type LineStatus = 'entered' | 'actual' | 'unknown' | 'empty' | 'notApplicable'

export type LineSource = 'input' | 'actual' | 'photo' | 'subsidy' | 'depositSettlement' | 'loanSettlement'

export interface LineItem {
  key: string
  label: string
  category: 'asset' | 'expense'
  /** 계산에 반영된 금액. 미확정·미입력·해당없음이면 null */
  amount: number | null
  status: LineStatus
  source: LineSource
  /** 보증금 정산 상세 계산으로 금액이 정해졌거나 조정된 경우의 근거 */
  adjustment?: LineAdjustment
}

export type LineAdjustment =
  /** 예상 반환 보증금 = 계약상 보증금 − 공제 합계 */
  | { kind: 'depositNet'; contractDeposit: number; totalDeduction: number; excessDeduction: number; hasUnknownDeduction: boolean }
  /** 보증금에서 공제되는 비용과 겹쳐 지출 계산에서 제외한 금액 (입력값은 그대로) */
  | { kind: 'depositOverlap'; enteredAmount: number; excludedAmount: number; confirmed: boolean }
  /** 대출 정산 상세 계산 결과로 대체된 금액 */
  | { kind: 'loanSettlement'; loanCount: number; errorCount: number; incompleteCount: number }

export type ResultConfidence =
  /** 모든 항목이 입력됨 */
  | 'complete'
  /** 세금이 미확정/미입력 → 세금 차감 전 금액 */
  | 'taxPending'
  /** 세금 외 일부 항목이 미확정/미입력 */
  | 'partial'

export interface ExpenseShare {
  key: string
  label: string
  amount: number
  ratio: number
}

export interface FinanceSummary {
  totalAssets: number
  totalExpenses: number
  /** 회수·보유 자금 - 지출·상환 예정액 (확인된 항목 기준) */
  netCash: number
  assetItems: LineItem[]
  expenseItems: LineItem[]
  /** 계산에 반영되지 않은 (미확정·미입력) 항목 */
  unresolvedItems: LineItem[]
  confidence: ResultConfidence
  remainingLoan: number | null
  remainingLoanStatus: LineStatus
  largestExpense: ExpenseShare | null
  expenseBreakdown: ExpenseShare[]
  /** 보증금 정산 상세 계산 결과와 지출 중복 판정. 상세 계산을 쓰지 않으면 null */
  depositSettlement: DepositSettlementSummary | null
  /** 대출 정산 상세 계산 결과. 상세 계산을 쓰지 않으면 null */
  loanSettlement: LoanSettlementResult | null
}

export type DisplayUnit = 'won' | 'manwon'
