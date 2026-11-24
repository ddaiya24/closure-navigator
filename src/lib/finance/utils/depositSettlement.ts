import type {
  DepositDeductionKey,
  DepositDeductionLine,
  DepositInputMode,
  DepositOverlap,
  DepositOverlapDecision,
  DepositOverlapId,
  DepositSettlement,
  DepositSettlementResult,
} from '../types/deposit'
import type { ExpenseKey, MoneyInput } from '../types/finance'
import { MAX_AMOUNT } from './format'

/**
 * 공제 항목 정의.
 * 공제액이 보증금을 넘으면 이 순서대로 보증금에서 충당된 것으로 본다 (계산 결과가 항상 같도록 고정).
 */
export const DEPOSIT_DEDUCTION_FIELDS: { key: DepositDeductionKey; label: string; hint: string }[] = [
  { key: 'unpaidRent', label: '미납 임대료', hint: '보증금에서 빼기로 한 밀린 월세' },
  { key: 'unpaidMaintenance', label: '미납 관리비', hint: '보증금에서 빼기로 한 밀린 관리비' },
  { key: 'restoration', label: '보증금 공제 원상복구비', hint: '임대인이 보증금에서 빼기로 합의한 원상복구비' },
  { key: 'other', label: '기타 합의 공제액', hint: '그 밖에 보증금에서 빼기로 합의한 금액' },
]

/** 보증금 공제 항목과 겹칠 수 있는 기존 지출 항목 */
export const DEPOSIT_OVERLAP_PAIRS: {
  id: DepositOverlapId
  expenseKey: ExpenseKey
  expenseLabel: string
  deductionKeys: DepositDeductionKey[]
  deductionLabel: string
}[] = [
  {
    id: 'rent',
    expenseKey: 'unpaidRent',
    expenseLabel: '미지급 임대료·관리비',
    deductionKeys: ['unpaidRent', 'unpaidMaintenance'],
    deductionLabel: '미납 임대료·관리비',
  },
  {
    id: 'restoration',
    expenseKey: 'demolition',
    expenseLabel: '철거 및 원상복구 비용',
    deductionKeys: ['restoration'],
    deductionLabel: '원상복구비',
  },
  {
    id: 'other',
    expenseKey: 'otherExpense',
    expenseLabel: '기타 예상 지출',
    deductionKeys: ['other'],
    deductionLabel: '기타 합의 공제액',
  },
]

export const DEPOSIT_NOTE_MAX_LENGTH = 40

export function createEmptyDepositSettlement(): DepositSettlement {
  return {
    mode: 'simple',
    contractDeposit: null,
    deductions: { unpaidRent: null, unpaidMaintenance: null, restoration: null, other: null },
    otherNote: '',
    overlapDecisions: {},
  }
}

const isMoney = (v: unknown): v is MoneyInput =>
  v === null ||
  v === 'unknown' ||
  (typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= MAX_AMOUNT)

const isDecision = (v: unknown): v is DepositOverlapDecision => v === 'sameCost' || v === 'separateCash'

/**
 * 저장된 보증금 정산 데이터 보정.
 * 값이 없으면(이전 버전 데이터) undefined를 돌려 기존 단일 보증금 입력 방식이 그대로 유지되게 한다.
 * 잘못된 금액은 미입력(null)으로, 알 수 없는 값은 기본값으로 바꾼다.
 */
export function sanitizeDepositSettlement(raw: unknown): DepositSettlement | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const r = raw as Record<string, unknown>
  const d = createEmptyDepositSettlement()
  const rawDeductions = (r.deductions && typeof r.deductions === 'object' ? r.deductions : {}) as Record<string, unknown>
  const rawDecisions = (r.overlapDecisions && typeof r.overlapDecisions === 'object' ? r.overlapDecisions : {}) as Record<
    string,
    unknown
  >
  const deductions = { ...d.deductions }
  for (const key of Object.keys(deductions) as DepositDeductionKey[]) {
    if (isMoney(rawDeductions[key])) deductions[key] = rawDeductions[key]
  }
  const overlapDecisions: DepositSettlement['overlapDecisions'] = {}
  for (const pair of DEPOSIT_OVERLAP_PAIRS) {
    const v = rawDecisions[pair.id]
    if (isDecision(v)) overlapDecisions[pair.id] = v
  }
  return {
    mode: r.mode === 'detailed' ? 'detailed' : 'simple',
    contractDeposit: isMoney(r.contractDeposit) ? r.contractDeposit : null,
    deductions,
    otherNote: typeof r.otherNote === 'string' ? r.otherNote.slice(0, DEPOSIT_NOTE_MAX_LENGTH) : '',
    overlapDecisions,
  }
}

/**
 * 입력 방식 전환.
 * 상세 계산으로 처음 전환할 때 계약상 보증금이 비어 있으면 기존 '반환받을 임대보증금' 값을 가져온다
 * (기존 값은 '미지급 임대료 공제 전 금액'이므로 계약상 보증금과 같은 의미). 기존 값은 지우거나 바꾸지 않는다.
 */
export function switchDepositMode(
  current: DepositSettlement | undefined,
  mode: DepositInputMode,
  legacyDeposit: MoneyInput,
): DepositSettlement {
  const base = current ?? createEmptyDepositSettlement()
  const contractDeposit = mode === 'detailed' && base.contractDeposit === null ? legacyDeposit : base.contractDeposit
  return { ...base, mode, contractDeposit }
}

/**
 * 보증금 정산 계산 (순수 함수 — 입력이 같으면 결과가 항상 같다).
 *
 * 총 공제액     = 미납 임대료 + 미납 관리비 + 보증금 공제 원상복구비 + 기타 공제액
 * 예상 반환액   = max(0, 계약상 보증금 − 총 공제액)
 * 추가 정산 가능 금액 = max(0, 총 공제액 − 계약상 보증금)
 *
 * - 미입력(null) 공제 항목은 0원으로 계산한다 (공제할 금액이 없음).
 * - 미확정('unknown') 공제 항목은 0원으로 보지 않고 계산에서 제외하며 hasUnknownDeduction으로 알린다.
 * - 계약상 보증금이 미입력·미확정이면 반환액을 계산하지 않는다(null).
 */
export function calculateDepositSettlement(settlement: DepositSettlement): DepositSettlementResult {
  const contract = settlement.contractDeposit
  const contractDeposit = typeof contract === 'number' ? contract : null
  const contractStatus = contract === null ? 'empty' : contract === 'unknown' ? 'unknown' : 'entered'

  let remaining = contractDeposit ?? 0
  const deductions: DepositDeductionLine[] = DEPOSIT_DEDUCTION_FIELDS.map((f) => {
    const v = settlement.deductions[f.key]
    if (v === 'unknown') return { key: f.key, label: f.label, amount: null, status: 'unknown', coveredByDeposit: 0 }
    const amount = typeof v === 'number' ? v : 0
    const coveredByDeposit = Math.min(amount, remaining)
    remaining -= coveredByDeposit
    return { key: f.key, label: f.label, amount, status: v === null ? 'empty' : 'entered', coveredByDeposit }
  })

  const totalDeduction = deductions.reduce((acc, d) => acc + (d.amount ?? 0), 0)
  return {
    contractDeposit,
    contractStatus,
    deductions,
    totalDeduction,
    expectedReturn: contractDeposit === null ? null : Math.max(0, contractDeposit - totalDeduction),
    excessDeduction: contractDeposit === null ? 0 : Math.max(0, totalDeduction - contractDeposit),
    hasUnknownDeduction: deductions.some((d) => d.status === 'unknown'),
  }
}

/**
 * 보증금 공제 항목과 기존 폐업 지출 항목의 중복 판정 (순수 함수).
 *
 * 같은 비용이 '보증금 공제'와 '현금 지출' 양쪽에서 빠지지 않도록, 지출과 공제가 모두 입력된 항목을 찾는다.
 * - 사용자가 '같은 비용'으로 확인했거나 아직 확인하지 않았으면,
 *   보증금으로 실제 충당되는 금액만큼(지출 금액 한도) 지출 계산에서 제외한다.
 * - '별개 현금 지급'으로 확인했으면 지출 금액을 그대로 계산한다.
 * 사용자가 입력한 지출 값 자체는 바꾸지 않는다.
 */
export function resolveDepositOverlaps(
  result: DepositSettlementResult,
  expenses: Record<ExpenseKey, MoneyInput>,
  decisions: DepositSettlement['overlapDecisions'],
): DepositOverlap[] {
  const overlaps: DepositOverlap[] = []
  for (const pair of DEPOSIT_OVERLAP_PAIRS) {
    const expense = expenses[pair.expenseKey]
    if (typeof expense !== 'number' || expense <= 0) continue
    const lines = result.deductions.filter((d) => pair.deductionKeys.includes(d.key))
    const deductionAmount = lines.reduce((acc, d) => acc + (d.amount ?? 0), 0)
    if (deductionAmount <= 0) continue
    const coveredAmount = lines.reduce((acc, d) => acc + d.coveredByDeposit, 0)
    const decision = decisions[pair.id] ?? null
    overlaps.push({
      id: pair.id,
      expenseKey: pair.expenseKey,
      expenseLabel: pair.expenseLabel,
      deductionLabel: pair.deductionLabel,
      expenseAmount: expense,
      deductionAmount,
      coveredAmount,
      decision,
      excludedFromExpense: decision === 'separateCash' ? 0 : Math.min(expense, coveredAmount),
    })
  }
  return overlaps
}
