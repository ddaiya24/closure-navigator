import type { MoneyInput } from '../types/finance'
import type {
  LoanEntry,
  LoanIssue,
  LoanKind,
  LoanRepayCondition,
  LoanResult,
  LoanSettlement,
  LoanSettlementResult,
} from '../types/loan'
import { isValidDateString } from './cashFlow'
import { MAX_AMOUNT } from './format'

export const LOAN_KINDS: { value: LoanKind; label: string }[] = [
  { value: 'business', label: '일반 사업자대출' },
  { value: 'policy', label: '정책자금' },
  { value: 'guaranteed', label: '보증부대출' },
  { value: 'other', label: '기타' },
]

export const LOAN_CONDITIONS: { value: LoanRepayCondition; label: string }[] = [
  { value: 'unconfirmed', label: '확인 전' },
  { value: 'lumpSum', label: '일시상환 예정' },
  { value: 'installmentAgreed', label: '분할상환 협의 완료' },
  { value: 'other', label: '기타' },
]

export const LOAN_NAME_MAX_LENGTH = 40
export const MAX_LOANS = 20

export const LOAN_ISSUE_MESSAGES: Record<LoanIssue, string> = {
  repayExceedsBalance: '상환 예정 원금이 현재 원금 잔액보다 큽니다. 이 값은 계산에 반영하지 않았습니다.',
  balanceEmpty: '현재 원금 잔액을 입력해야 잔여 원금을 계산할 수 있습니다.',
  balanceUnknown: '현재 원금 잔액이 미확정이라 잔여 원금을 계산하지 않았습니다.',
  repayEmpty: '상환 예정 원금을 입력하세요. 상환하지 않으면 0을 입력합니다.',
  repayUnknown: '상환 예정 원금이 미확정이라 지출과 잔여 원금에 반영하지 않았습니다.',
  costUnknown: '미확정인 이자·수수료는 지출에서 제외했습니다.',
}

export function createEmptyLoanSettlement(): LoanSettlement {
  return { mode: 'simple', loans: [] }
}

export function createLoanEntry(id: string): LoanEntry {
  return {
    id,
    name: '',
    kind: 'business',
    principalBalance: null,
    repayPrincipal: null,
    interest: null,
    fees: null,
    repayDate: null,
    costDate: null,
    condition: 'unconfirmed',
  }
}

/** 화면 표시용 대출 이름 */
export function loanLabel(loan: Pick<LoanEntry, 'name'>, index: number): string {
  return loan.name.trim() || `대출 ${index + 1}`
}

const num = (v: MoneyInput) => (typeof v === 'number' ? v : null)

/**
 * 대출 1건 계산 (순수 함수).
 *
 * 잔여 대출 원금 = 현재 대출 원금 잔액 − 폐업 시 상환 예정 원금
 * 폐업 시 대출 관련 현금 지출 = 상환 예정 원금 + 예상 이자 + 중도상환수수료·기타 비용
 *
 * - 상환 예정 원금이 원금 잔액보다 크면 오류로 표시하고 상환 원금·잔여 원금을 반영하지 않는다.
 * - 이자·수수료의 미입력은 0원, 미확정은 제외한다. 원금 항목의 미입력·미확정은 0원으로 보지 않는다.
 */
export function calculateLoan(loan: LoanEntry, index = 0): LoanResult {
  const issues: LoanIssue[] = []
  const balance = num(loan.principalBalance)
  let repay = num(loan.repayPrincipal)

  if (loan.principalBalance === null) issues.push('balanceEmpty')
  if (loan.principalBalance === 'unknown') issues.push('balanceUnknown')
  if (loan.repayPrincipal === null) issues.push('repayEmpty')
  if (loan.repayPrincipal === 'unknown') issues.push('repayUnknown')
  if (balance !== null && repay !== null && repay > balance) {
    issues.push('repayExceedsBalance')
    repay = null
  }
  if (loan.interest === 'unknown' || loan.fees === 'unknown') issues.push('costUnknown')

  const interestAndFees = (num(loan.interest) ?? 0) + (num(loan.fees) ?? 0)
  return {
    id: loan.id,
    label: loanLabel(loan, index),
    principalBalance: balance,
    repayPrincipal: repay,
    interestAndFees,
    cashOutflow: (repay ?? 0) + interestAndFees,
    remainingPrincipal: balance !== null && repay !== null ? balance - repay : null,
    issues,
  }
}

/** 여러 대출 합산 (순수 함수 — 입력이 같으면 결과가 항상 같다) */
export function calculateLoanSettlement(loans: readonly LoanEntry[]): LoanSettlementResult {
  const results = loans.map((l, i) => calculateLoan(l, i))
  const total = (pick: (r: LoanResult) => number | null) => results.reduce((acc, r) => acc + (pick(r) ?? 0), 0)
  return {
    loans: results,
    totalBalance: total((r) => r.principalBalance),
    totalRepayPrincipal: total((r) => r.repayPrincipal),
    totalInterestAndFees: total((r) => r.interestAndFees),
    totalCashOutflow: total((r) => r.cashOutflow),
    totalRemainingPrincipal: total((r) => r.remainingPrincipal),
    errorCount: results.filter((r) => r.issues.includes('repayExceedsBalance')).length,
    incompleteCount: results.filter((r) => r.issues.some((i) => i !== 'repayExceedsBalance')).length,
  }
}

/** 상세 계산 결과를 실제 계산에 쓰는지 (대출이 1건 이상 등록된 상세 모드) */
export function isLoanSettlementActive(settlement: LoanSettlement | undefined): settlement is LoanSettlement {
  return settlement?.mode === 'detailed' && settlement.loans.length > 0
}

const isMoney = (v: unknown): v is MoneyInput =>
  v === null ||
  v === 'unknown' ||
  (typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= MAX_AMOUNT)

const money = (v: unknown): MoneyInput => (isMoney(v) ? v : null)
const isDate = isValidDateString

/**
 * 저장된 대출 정산 데이터 보정.
 * 값이 없으면(이전 버전 데이터) undefined → 기존 대출 상환액·잔여 채무 입력 방식 유지.
 */
export function sanitizeLoanSettlement(raw: unknown): LoanSettlement | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const r = raw as Record<string, unknown>
  const rawLoans = Array.isArray(r.loans) ? r.loans.slice(0, MAX_LOANS) : []
  const seen = new Set<string>()
  const loans: LoanEntry[] = []
  rawLoans.forEach((item, i) => {
    if (!item || typeof item !== 'object') return
    const l = item as Record<string, unknown>
    let id = typeof l.id === 'string' && l.id ? l.id.slice(0, 64) : `loan-${i + 1}`
    if (seen.has(id)) id = `${id}-${i + 1}`
    seen.add(id)
    loans.push({
      id,
      name: typeof l.name === 'string' ? l.name.slice(0, LOAN_NAME_MAX_LENGTH) : '',
      kind: LOAN_KINDS.some((k) => k.value === l.kind) ? (l.kind as LoanKind) : 'other',
      principalBalance: money(l.principalBalance),
      repayPrincipal: money(l.repayPrincipal),
      interest: money(l.interest),
      fees: money(l.fees),
      repayDate: isDate(l.repayDate) ? l.repayDate : null,
      costDate: isDate(l.costDate) ? l.costDate : null,
      condition: LOAN_CONDITIONS.some((c) => c.value === l.condition) ? (l.condition as LoanRepayCondition) : 'unconfirmed',
    })
  })
  return { mode: r.mode === 'detailed' ? 'detailed' : 'simple', loans }
}
