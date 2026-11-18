import type { AssetKey, BusinessProfile, ExpenseKey, FinanceFieldKey } from '../types/finance'

export interface FieldMeta {
  key: FinanceFieldKey
  label: string
  hint?: string
}

export const ASSET_FIELDS: (FieldMeta & { key: AssetKey })[] = [
  { key: 'cash', label: '현재 보유 현금·예금' },
  { key: 'depositReturn', label: '반환받을 임대보증금', hint: '미지급 임대료 공제 전 금액' },
  { key: 'equipmentSale', label: '집기·시설 처분 예상 수익' },
  { key: 'inventorySale', label: '재고 처분 예상 수익' },
  { key: 'receivables', label: '미수금 회수 예상액', hint: '외상 매출금, 카드 매출 미입금액 등' },
]

export const EXPENSE_FIELDS: (FieldMeta & { key: ExpenseKey })[] = [
  { key: 'loanRepayment', label: '폐업 시 상환할 대출 금액' },
  { key: 'demolition', label: '철거 및 원상복구 비용' },
  { key: 'unpaidRent', label: '미지급 임대료·관리비' },
  { key: 'employeeSettlement', label: '직원 퇴직금·미지급 임금' },
  { key: 'contractPenalty', label: '계약 해지 위약금', hint: '렌탈·통신·카드단말기·프랜차이즈 등' },
  { key: 'otherExpense', label: '기타 예상 지출' },
  { key: 'estimatedTax', label: '예상 납부 세금', hint: '세무사·홈택스 등으로 확인한 금액만 입력하세요' },
]

export const REMAINING_LOAN_FIELD: FieldMeta = {
  key: 'remainingLoan',
  label: '폐업 후에도 남는 대출 잔액',
  hint: '폐업 시 현금으로 갚지 않고 계속 상환할 금액 — 잔여 현금 계산에는 포함하지 않습니다',
}

export const FIELD_LABELS: Record<FinanceFieldKey, string> = Object.fromEntries(
  [...ASSET_FIELDS, ...EXPENSE_FIELDS, REMAINING_LOAN_FIELD].map((f) => [f.key, f.label]),
) as Record<FinanceFieldKey, string>

/**
 * 사업장 정보에 따라 해당 항목이 적용되는지 판단.
 * 선택하지 않은 경우(null)는 적용되는 것으로 본다.
 */
export function isFieldApplicable(key: FinanceFieldKey, profile: BusinessProfile): boolean {
  if (key === 'employeeSettlement') return profile.hasEmployees !== false
  if (key === 'depositReturn' || key === 'unpaidRent') return profile.isLeased !== false
  return true
}
