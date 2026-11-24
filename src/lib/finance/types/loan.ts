import type { MoneyInput } from './finance'

/** 대출 종류 — 종류만으로 상환기한·일시상환 의무를 판단하지 않는다 (표시·분류용) */
export type LoanKind = 'business' | 'policy' | 'guaranteed' | 'other'

/** 사용자가 확인한 상환 조건 */
export type LoanRepayCondition = 'unconfirmed' | 'lumpSum' | 'installmentAgreed' | 'other'

/**
 * 대출 입력 방식
 * - simple  : 기존 '폐업 시 상환할 대출 금액'(expenses.loanRepayment)과 '폐업 후 남는 대출 잔액'(remainingLoan)을 그대로 사용
 * - detailed: 대출 목록으로 계산한 결과를 사용 (대출이 1건 이상일 때)
 */
export type LoanInputMode = 'simple' | 'detailed'

/** 저장되는 대출 1건 (모든 금액은 원 단위) */
export interface LoanEntry {
  id: string
  /** 대출명 또는 금융기관 (선택) */
  name: string
  kind: LoanKind
  /** 현재 대출 원금 잔액 */
  principalBalance: MoneyInput
  /** 폐업 시 상환 예정 원금 */
  repayPrincipal: MoneyInput
  /** 정산일까지 예상 이자 */
  interest: MoneyInput
  /** 중도상환수수료 및 기타 정산 비용 */
  fees: MoneyInput
  /** 상환 예정일 YYYY-MM-DD (선택) — 원금 상환 현금흐름 날짜 */
  repayDate: string | null
  /** 이자·수수료 지급 예정일 YYYY-MM-DD (선택). 이전 데이터에는 없을 수 있음 */
  costDate?: string | null
  condition: LoanRepayCondition
}

export interface LoanSettlement {
  mode: LoanInputMode
  loans: LoanEntry[]
}

export type LoanIssue =
  /** 상환 예정 원금 > 현재 원금 잔액 → 상환 원금·잔여 원금을 계산에 반영하지 않음 */
  | 'repayExceedsBalance'
  | 'balanceEmpty'
  | 'balanceUnknown'
  | 'repayEmpty'
  | 'repayUnknown'
  | 'costUnknown'

export interface LoanResult {
  id: string
  label: string
  /** 현재 원금 잔액 (미입력·미확정이면 null) */
  principalBalance: number | null
  /** 계산에 반영한 상환 예정 원금 (미입력·미확정·오류면 null) */
  repayPrincipal: number | null
  /** 이자 + 수수료 (미확정 항목 제외, 미입력은 0) */
  interestAndFees: number
  /** 폐업 시 대출 관련 현금 지출 = 상환 원금 + 이자 + 수수료 (반영 가능한 값만) */
  cashOutflow: number
  /** 잔여 대출 원금 = 원금 잔액 − 상환 예정 원금 (계산할 수 없으면 null) */
  remainingPrincipal: number | null
  issues: LoanIssue[]
}

export interface LoanSettlementResult {
  loans: LoanResult[]
  /** 현재 총 대출 원금 잔액 */
  totalBalance: number
  /** 폐업 시 총 원금 상환 예정액 */
  totalRepayPrincipal: number
  /** 총 예상 이자 + 수수료 */
  totalInterestAndFees: number
  /** 폐업 시 총 대출 관련 현금 지출 */
  totalCashOutflow: number
  /** 폐업 후 총 잔여 대출 원금 */
  totalRemainingPrincipal: number
  /** 오류가 있는 대출 수 */
  errorCount: number
  /** 미입력·미확정으로 일부 금액을 계산하지 못한 대출 수 */
  incompleteCount: number
}
