import { ASSET_FIELDS, EXPENSE_FIELDS, isFieldApplicable } from '../data/financeFields'
import type {
  AssetKey,
  BusinessProfile,
  ExpenseShare,
  FinanceInputs,
  FinanceSummary,
  LineItem,
  LineStatus,
  MoneyInput,
  ResultConfidence,
} from '../types/finance'
import type { DepositSettlementSummary } from '../types/deposit'
import type { LoanSettlementResult } from '../types/loan'
import type { IntegrationData } from '../types/integrations'
import { calculateDepositSettlement, resolveDepositOverlaps } from './depositSettlement'
import { calculateLoanSettlement, isLoanSettlementActive } from './loanSettlement'
import { summarizeDisposal, summarizeSubsidies } from './integrationCalculator'

export function moneyStatus(value: MoneyInput): LineStatus {
  if (value === null) return 'empty'
  if (value === 'unknown') return 'unknown'
  return 'entered'
}

/** 계산용 숫자 값 (미확정·미입력은 0으로 취급하되, 별도로 미반영 항목으로 표시) */
export function moneyValue(value: MoneyInput): number {
  return typeof value === 'number' ? value : 0
}

function buildLine(
  key: string,
  label: string,
  category: LineItem['category'],
  value: MoneyInput,
  applicable: boolean,
): LineItem {
  if (!applicable) return { key, label, category, amount: null, status: 'notApplicable', source: 'input' }
  const status = moneyStatus(value)
  return {
    key,
    label,
    category,
    amount: typeof value === 'number' ? value : null,
    status,
    source: 'input',
  }
}

function buildAssetLine(
  key: AssetKey,
  label: string,
  profile: BusinessProfile,
  inputs: FinanceInputs,
  integrations: IntegrationData | undefined,
  settlement: DepositSettlementSummary | null,
): LineItem {
  const applicable = isFieldApplicable(key, profile)
  const actual = inputs.actualRecovered[key]
  if (applicable && actual !== undefined) {
    return { key, label, category: 'asset', amount: actual, status: 'actual', source: 'actual' }
  }
  if (key === 'depositReturn' && applicable && settlement) {
    const { result } = settlement
    if (result.expectedReturn === null) {
      return { key, label, category: 'asset', amount: null, status: result.contractStatus, source: 'depositSettlement' }
    }
    return {
      key,
      label,
      category: 'asset',
      amount: result.expectedReturn,
      status: 'entered',
      source: 'depositSettlement',
      adjustment: {
        kind: 'depositNet',
        contractDeposit: result.contractDeposit!,
        totalDeduction: result.totalDeduction,
        excessDeduction: result.excessDeduction,
        hasUnknownDeduction: result.hasUnknownDeduction,
      },
    }
  }
  if (key === 'equipmentSale' && inputs.equipmentSource === 'photo') {
    const items = integrations?.disposalItems ?? []
    if (items.length === 0) {
      return { key, label, category: 'asset', amount: null, status: 'empty', source: 'photo' }
    }
    const { total } = summarizeDisposal(items)
    return { key, label, category: 'asset', amount: total, status: 'entered', source: 'photo' }
  }
  return buildLine(key, label, 'asset', inputs.assets[key], applicable)
}

const isCounted = (item: LineItem) => item.amount !== null
const isUnresolved = (item: LineItem) => item.status === 'unknown' || item.status === 'empty'
const sum = (items: LineItem[]) => items.reduce((acc, i) => acc + (i.amount ?? 0), 0)

/**
 * 폐업 재무 계산 (순수 함수).
 *
 * 회수·보유 자금 = 현금 + 보증금 + 집기 처분 + 재고 처분 + 미수금 (+ 지급 확정/수령 지원금)
 * 지출·상환 예정액 = 대출 상환 + 철거비 + 미지급 임대료 + 직원 정산 + 위약금 + 기타 + 세금
 * 예상 잔여 현금 = 회수·보유 자금 − 지출·상환 예정액
 *
 * 폐업 후 남는 대출 잔액은 현금 지출과 중복되지 않도록 별도로만 표시한다.
 */
export function calculateFinance(
  profile: BusinessProfile,
  inputs: FinanceInputs,
  integrations?: IntegrationData,
): FinanceSummary {
  const settlement = buildDepositSettlement(profile, inputs)
  const assetItems = ASSET_FIELDS.map((f) => buildAssetLine(f.key, f.label, profile, inputs, integrations, settlement))

  if (integrations && integrations.subsidies.length > 0) {
    const subsidy = summarizeSubsidies(integrations.subsidies)
    if (subsidy.received > 0) {
      assetItems.push({
        key: 'subsidyReceived',
        label: '지원금 (수령 완료)',
        category: 'asset',
        amount: subsidy.received,
        status: 'actual',
        source: 'subsidy',
      })
    }
    if (subsidy.approved > 0) {
      assetItems.push({
        key: 'subsidyApproved',
        label: '지원금 (지급 확정)',
        category: 'asset',
        amount: subsidy.approved,
        status: 'entered',
        source: 'subsidy',
      })
    }
  }

  const loanSettlement = isLoanSettlementActive(inputs.loanSettlement)
    ? calculateLoanSettlement(inputs.loanSettlement.loans)
    : null
  const expenseItems = applyLoanSettlement(
    EXPENSE_FIELDS.map((f) =>
      applyDepositOverlap(
        buildLine(f.key, f.label, 'expense', inputs.expenses[f.key], isFieldApplicable(f.key, profile)),
        settlement,
      ),
    ),
    loanSettlement,
  )

  const totalAssets = sum(assetItems.filter(isCounted))
  const totalExpenses = sum(expenseItems.filter(isCounted))
  const unresolvedItems = [...assetItems, ...expenseItems].filter(isUnresolved)
  // 미확정 보증금 공제 항목은 반환액 계산에서 빠져 있으므로 '반영되지 않은 항목'으로 알린다
  if (settlement?.result.hasUnknownDeduction) {
    unresolvedItems.push({
      key: 'depositDeductionUnknown',
      label: '보증금 공제 항목',
      category: 'asset',
      amount: null,
      status: 'unknown',
      source: 'depositSettlement',
    })
  }
  // 대출 정산에서 미입력·미확정·오류로 계산하지 못한 금액
  loanSettlement?.loans.forEach((loan) => {
    if (loan.issues.length === 0) return
    const onlyEmpty = loan.issues.every((i) => i === 'balanceEmpty' || i === 'repayEmpty')
    unresolvedItems.push({
      key: `loan:${loan.id}`,
      label: `대출 정산 · ${loan.label}${loan.issues.includes('repayExceedsBalance') ? ' (입력 오류)' : ''}`,
      category: 'expense',
      amount: null,
      status: onlyEmpty ? 'empty' : 'unknown',
      source: 'loanSettlement',
    })
  })

  const taxItem = expenseItems.find((i) => i.key === 'estimatedTax')!
  let confidence: ResultConfidence = 'complete'
  if (isUnresolved(taxItem)) confidence = 'taxPending'
  else if (unresolvedItems.length > 0) confidence = 'partial'

  const expenseBreakdown: ExpenseShare[] = expenseItems
    .filter((i) => (i.amount ?? 0) > 0)
    .map((i) => ({
      key: i.key,
      label: i.label,
      amount: i.amount!,
      ratio: totalExpenses > 0 ? i.amount! / totalExpenses : 0,
    }))
    .sort((a, b) => b.amount - a.amount)

  return {
    totalAssets,
    totalExpenses,
    netCash: totalAssets - totalExpenses,
    assetItems,
    expenseItems,
    unresolvedItems,
    confidence,
    // 대출 정산 상세 계산을 쓰면 잔여 채무는 '폐업 후 총 잔여 대출 원금'으로 대체 (잔여 현금 계산에는 포함하지 않음)
    remainingLoan: loanSettlement
      ? loanSettlement.totalRemainingPrincipal
      : typeof inputs.remainingLoan === 'number'
        ? inputs.remainingLoan
        : null,
    remainingLoanStatus: loanSettlement ? 'entered' : moneyStatus(inputs.remainingLoan),
    largestExpense: expenseBreakdown[0] ?? null,
    expenseBreakdown,
    depositSettlement: settlement,
    loanSettlement,
  }
}

/**
 * 대출 정산 상세 계산 결과를 지출에 반영.
 * 기존 '폐업 시 상환할 대출 금액' 입력값 대신 상환 예정 원금 합계를 쓰고(같은 대출 비용의 이중 차감 방지),
 * 이자·수수료는 원금과 분리된 지출 항목으로 추가한다. 입력값 자체는 변경하지 않는다.
 */
function applyLoanSettlement(items: LineItem[], loan: LoanSettlementResult | null): LineItem[] {
  if (!loan) return items
  const adjustment = {
    kind: 'loanSettlement' as const,
    loanCount: loan.loans.length,
    errorCount: loan.errorCount,
    incompleteCount: loan.incompleteCount,
  }
  return items.flatMap((item) => {
    if (item.key !== 'loanRepayment') return [item]
    return [
      {
        ...item,
        label: '폐업 시 상환할 대출 원금',
        amount: loan.totalRepayPrincipal,
        status: 'entered',
        source: 'loanSettlement',
        adjustment,
      },
      {
        key: 'loanInterestFees',
        label: '대출 이자·중도상환수수료',
        category: 'expense',
        amount: loan.totalInterestAndFees,
        status: 'entered',
        source: 'loanSettlement',
      },
    ]
  })
}

/** 보증금 상세 계산을 쓰는 경우에만 정산 결과와 지출 중복 판정을 만든다 */
function buildDepositSettlement(profile: BusinessProfile, inputs: FinanceInputs): DepositSettlementSummary | null {
  const deposit = inputs.depositSettlement
  if (deposit?.mode !== 'detailed' || !isFieldApplicable('depositReturn', profile)) return null
  const result = calculateDepositSettlement(deposit)
  return { result, overlaps: resolveDepositOverlaps(result, inputs.expenses, deposit.overlapDecisions) }
}

/** 보증금에서 이미 공제되는 금액을 지출 계산에서 제외 (입력값은 변경하지 않음) */
function applyDepositOverlap(line: LineItem, settlement: DepositSettlementSummary | null): LineItem {
  const overlap = settlement?.overlaps.find((o) => o.expenseKey === line.key)
  if (!overlap || line.amount === null) return line
  if (overlap.excludedFromExpense === 0 && overlap.decision === 'separateCash') return line
  return {
    ...line,
    amount: line.amount - overlap.excludedFromExpense,
    adjustment: {
      kind: 'depositOverlap',
      enteredAmount: line.amount,
      excludedAmount: overlap.excludedFromExpense,
      confirmed: overlap.decision !== null,
    },
  }
}

/** 결과 신뢰도에 따른 대표 금액 라벨 */
export function netCashLabel(confidence: ResultConfidence): string {
  switch (confidence) {
    case 'complete':
      return '예상 폐업 후 잔여 현금'
    case 'taxPending':
      return '현재 확인된 정산 잔액 (세금 차감 전)'
    case 'partial':
      return '현재 확인된 정산 잔액 (일부 항목 미반영)'
  }
}

/** 입력이 하나라도 있는지 (빈 상태 판단용) */
export function hasAnyInput(inputs: FinanceInputs): boolean {
  const values: MoneyInput[] = [
    ...Object.values(inputs.assets),
    ...Object.values(inputs.expenses),
    inputs.remainingLoan,
  ]
  return values.some((v) => v !== null)
}
