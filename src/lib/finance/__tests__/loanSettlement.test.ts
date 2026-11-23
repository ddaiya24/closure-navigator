import { describe, expect, it } from 'vitest'
import { createEmptyInputs } from '../data/defaults'
import { createDemoState } from '../data/demoData'
import { createLocalStorageRepository, sanitizeState } from '../services/financeStorage'
import type { FinanceInputs } from '../types/finance'
import type { LoanEntry } from '../types/loan'
import { createEmptyDepositSettlement } from '../utils/depositSettlement'
import { calculateFinance } from '../utils/financeCalculator'
import {
  calculateLoan,
  calculateLoanSettlement,
  createLoanEntry,
  sanitizeLoanSettlement,
} from '../utils/loanSettlement'
import { calculateScenarios, createDefaultScenarioSettings } from '../utils/scenarioCalculator'

const M = 10_000 // 만원

function loan(id: string, balance: LoanEntry['principalBalance'], repay: LoanEntry['repayPrincipal'], extra: Partial<LoanEntry> = {}): LoanEntry {
  return { ...createLoanEntry(id), principalBalance: balance, repayPrincipal: repay, ...extra }
}

const profile = () => createDemoState().profile
const withLoans = (inputs: FinanceInputs, loans: LoanEntry[]): FinanceInputs => ({ ...inputs, loanSettlement: { mode: 'detailed', loans } })

function memoryStorage() {
  const map = new Map<string, string>()
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  }
}

describe('1~3. 대출 1건 계산', () => {
  it('1. 원금 3,000만 · 상환 1,000만 · 이자 30만 → 현금 지출 1,030만, 잔여 원금 2,000만', () => {
    const r = calculateLoan(loan('a', 3_000 * M, 1_000 * M, { interest: 30 * M }))
    expect(r.cashOutflow).toBe(1_030 * M)
    expect(r.remainingPrincipal).toBe(2_000 * M)
    expect(r.repayPrincipal).toBe(1_000 * M)
    expect(r.interestAndFees).toBe(30 * M)
    expect(r.issues).toEqual([])
  })

  it('2. 원금 2,000만 · 상환 2,000만 → 잔여 원금 0원', () => {
    expect(calculateLoan(loan('a', 2_000 * M, 2_000 * M)).remainingPrincipal).toBe(0)
  })

  it('3. 원금 3,000만 · 상환 0원 → 잔여 원금 3,000만', () => {
    const r = calculateLoan(loan('a', 3_000 * M, 0))
    expect(r.remainingPrincipal).toBe(3_000 * M)
    expect(r.cashOutflow).toBe(0)
  })

  it('수수료는 원금과 분리해 이자·수수료로 합산', () => {
    const r = calculateLoan(loan('a', 1_000 * M, 500 * M, { interest: 10 * M, fees: 7 * M }))
    expect(r.interestAndFees).toBe(17 * M)
    expect(r.cashOutflow).toBe(517 * M)
  })
})

describe('4. 상환 예정 원금 > 원금 잔액', () => {
  it('오류로 표시하고 상환 원금·잔여 원금을 계산에 반영하지 않는다', () => {
    const r = calculateLoan(loan('a', 1_000 * M, 1_500 * M, { interest: 20 * M }))
    expect(r.issues).toContain('repayExceedsBalance')
    expect(r.repayPrincipal).toBeNull()
    expect(r.remainingPrincipal).toBeNull()
    expect(r.cashOutflow).toBe(20 * M) // 이자는 그대로
  })

  it('대시보드 계산에서 오류 대출의 원금은 지출·잔여 채무에 들어가지 않고 확인 항목으로 표시', () => {
    const s = calculateFinance(profile(), withLoans(createEmptyInputs(), [loan('a', 1_000 * M, 1_500 * M)]))
    expect(s.expenseItems.find((i) => i.key === 'loanRepayment')!.amount).toBe(0)
    expect(s.remainingLoan).toBe(0)
    expect(s.loanSettlement!.errorCount).toBe(1)
    expect(s.unresolvedItems.some((i) => i.key === 'loan:a' && i.label.includes('입력 오류'))).toBe(true)
  })
})

describe('5. 여러 대출 합산', () => {
  it('원금 잔액·상환 원금·현금 지출·잔여 원금을 각각 합산', () => {
    const r = calculateLoanSettlement([
      loan('a', 3_000 * M, 1_000 * M, { interest: 30 * M }),
      loan('b', 2_000 * M, 2_000 * M, { fees: 40 * M }),
      loan('c', 5_000 * M, 0, { kind: 'policy' }),
    ])
    expect(r.totalBalance).toBe(10_000 * M)
    expect(r.totalRepayPrincipal).toBe(3_000 * M)
    expect(r.totalInterestAndFees).toBe(70 * M)
    expect(r.totalCashOutflow).toBe(3_070 * M)
    expect(r.totalRemainingPrincipal).toBe(7_000 * M)
  })

  it('입력이 같으면 결과가 같고 입력을 바꾸지 않는다', () => {
    const loans = Object.freeze([Object.freeze(loan('a', 3_000 * M, 1_000 * M, { interest: 30 * M }))])
    expect(calculateLoanSettlement(loans)).toEqual(calculateLoanSettlement(loans))
  })
})

describe('6. 이중 계산 방지', () => {
  it('대출 정산을 쓰면 기존 대출 상환 입력값 대신 원금 합계를 쓰고 이자·수수료는 별도 항목', () => {
    const inputs = withLoans(createDemoState().inputs, [loan('a', 3_000 * M, 1_000 * M, { interest: 30 * M })])
    const s = calculateFinance(profile(), inputs)
    const repay = s.expenseItems.find((i) => i.key === 'loanRepayment')!
    const fee = s.expenseItems.find((i) => i.key === 'loanInterestFees')!
    expect(repay.amount).toBe(1_000 * M) // 기존 1,500만 입력값은 더하지 않음
    expect(fee.amount).toBe(30 * M)
    const legacy = calculateFinance(profile(), createDemoState().inputs)
    expect(s.totalExpenses).toBe(legacy.totalExpenses - 1_500 * M + 1_030 * M)
    // 기존 입력값은 그대로 보존
    expect(inputs.expenses.loanRepayment).toBe(1_500 * M)
    expect(inputs.remainingLoan).toBe(3_000 * M)
  })

  it('잔여 원금은 잔여 채무로만 표시하고 폐업 지출에서 빼지 않는다', () => {
    const s = calculateFinance(profile(), withLoans(createEmptyInputs(), [loan('a', 3_000 * M, 1_000 * M)]))
    expect(s.remainingLoan).toBe(2_000 * M)
    expect(s.totalExpenses).toBe(1_000 * M)
    expect(s.netCash).toBe(-1_000 * M)
  })

  it('보증금 반환액과 대출 상환액은 상계하지 않고 각각 회수·지출에 남는다', () => {
    const inputs = withLoans(createEmptyInputs(), [loan('a', 3_000 * M, 1_000 * M, { interest: 30 * M })])
    inputs.depositSettlement = {
      ...createEmptyDepositSettlement(),
      mode: 'detailed',
      contractDeposit: 2_000 * M,
      deductions: { unpaidRent: 150 * M, unpaidMaintenance: 30 * M, restoration: 200 * M, other: 0 },
    }
    const s = calculateFinance(profile(), inputs)
    expect(s.assetItems.find((i) => i.key === 'depositReturn')!.amount).toBe(1_620 * M)
    expect(s.expenseItems.find((i) => i.key === 'loanRepayment')!.amount).toBe(1_000 * M)
    expect(s.totalAssets).toBe(1_620 * M)
    expect(s.totalExpenses).toBe(1_030 * M)
    expect(s.netCash).toBe(590 * M)
    expect(s.depositSettlement!.overlaps).toEqual([]) // 대출은 보증금 공제 중복 판정 대상이 아님
  })

  it('상세 모드라도 대출이 0건이면 기존 입력값으로 계산 (전환만으로 지출이 사라지지 않음)', () => {
    const inputs = { ...createDemoState().inputs, loanSettlement: { mode: 'detailed' as const, loans: [] } }
    expect(calculateFinance(profile(), inputs)).toEqual({ ...calculateFinance(profile(), createDemoState().inputs) })
  })

  it('직접 입력으로 되돌리면 대출 목록이 남아 있어도 기존 계산과 같다', () => {
    const inputs = { ...createDemoState().inputs, loanSettlement: { mode: 'simple' as const, loans: [loan('a', 1 * M, 1 * M)] } }
    expect(calculateFinance(profile(), inputs)).toEqual(calculateFinance(profile(), createDemoState().inputs))
  })
})

describe('7. 저장 데이터 호환·보존', () => {
  it('이전 버전 데이터는 대출 상환액·잔여 채무를 그대로 불러오고 결과도 같다', async () => {
    const legacy = JSON.parse(JSON.stringify(createDemoState()))
    const storage = memoryStorage()
    storage.setItem('closure-navigator:finance:v1', JSON.stringify(legacy))
    const loaded = (await createLocalStorageRepository(storage).load())!
    expect(loaded.inputs.expenses.loanRepayment).toBe(1_500 * M)
    expect(loaded.inputs.remainingLoan).toBe(3_000 * M)
    expect(loaded.inputs.loanSettlement).toBeUndefined()
    expect(calculateFinance(loaded.profile, loaded.inputs)).toEqual(calculateFinance(legacy.profile, legacy.inputs))
  })

  it('대출 목록을 저장 후 그대로 불러온다', async () => {
    const state = createDemoState()
    state.inputs = withLoans(state.inputs, [
      loan('a', 3_000 * M, 1_000 * M, { name: '○○은행', interest: 30 * M, repayDate: '2026-12-31', condition: 'lumpSum' }),
      loan('b', 'unknown', null, { kind: 'guaranteed', fees: 'unknown' }),
    ])
    const repo = createLocalStorageRepository(memoryStorage())
    await repo.save(state)
    expect((await repo.load())!.inputs).toEqual(state.inputs)
  })

  it('기존 값을 대출 원금으로 자동 추정하지 않는다', () => {
    const s = calculateFinance(profile(), withLoans(createDemoState().inputs, [createLoanEntry('a')]))
    expect(s.loanSettlement!.totalBalance).toBe(0)
    expect(s.unresolvedItems.find((i) => i.key === 'loan:a')!.status).toBe('empty')
  })
})

describe('8. 대출 수정·삭제 → 대시보드·시나리오 갱신', () => {
  const settings = createDefaultScenarioSettings()
  const run = (loans: LoanEntry[]) => {
    const summary = calculateFinance(profile(), withLoans(createDemoState().inputs, loans))
    return { summary, scenarios: calculateScenarios(summary, settings) }
  }

  it('대출을 수정·삭제하면 지출과 세 시나리오 잔여 현금이 같은 만큼 바뀐다', () => {
    const a = loan('a', 3_000 * M, 1_000 * M, { interest: 30 * M })
    const b = loan('b', 2_000 * M, 500 * M)
    const two = run([a, b])
    const edited = run([{ ...a, repayPrincipal: 2_000 * M }, b])
    const deleted = run([a])
    expect(edited.summary.totalExpenses - two.summary.totalExpenses).toBe(1_000 * M)
    expect(deleted.summary.totalExpenses - two.summary.totalExpenses).toBe(-500 * M)
    expect(deleted.summary.remainingLoan).toBe(2_000 * M)
    edited.scenarios.forEach((s, i) => expect(s.netCash - two.scenarios[i].netCash).toBe(-1_000 * M))
    deleted.scenarios.forEach((s, i) => expect(s.netCash - two.scenarios[i].netCash).toBe(500 * M))
  })

  it('시나리오는 대출 원금·이자를 증감하지 않는다 — 세 시나리오 모두 같은 금액만큼만 영향', () => {
    const small = run([loan('a', 3_000 * M, 0)]) // 현금 지출 0
    const big = run([loan('a', 3_000 * M, 1_000 * M, { interest: 30 * M })]) // 현금 지출 1,030만
    big.scenarios.forEach((s, i) => {
      expect(s.values).not.toHaveProperty('loanRepayment')
      expect(s.values).not.toHaveProperty('loanInterestFees')
      expect(small.scenarios[i].netCash - s.netCash).toBe(1_030 * M) // 낙관·보수에서도 비율 조정 없음
    })
    expect(big.summary.remainingLoan).toBe(2_000 * M)
  })
})

describe('9. 미확정·0원·잘못된 입력', () => {
  it('원금 잔액 미확정은 0원과 구분: 잔여 원금 계산 불가, 상환액은 반영', () => {
    const unknown = calculateLoan(loan('a', 'unknown', 500 * M))
    expect(unknown.remainingPrincipal).toBeNull()
    expect(unknown.cashOutflow).toBe(500 * M)
    expect(unknown.issues).toContain('balanceUnknown')
    const zero = calculateLoan(loan('a', 0, 0))
    expect(zero.remainingPrincipal).toBe(0)
    expect(zero.issues).toEqual([])
  })

  it('상환 원금 미입력·미확정은 지출에 넣지 않고 확인 항목으로 표시', () => {
    expect(calculateLoan(loan('a', 1_000 * M, null)).issues).toContain('repayEmpty')
    const s = calculateFinance(profile(), withLoans(createEmptyInputs(), [loan('a', 1_000 * M, 'unknown')]))
    expect(s.totalExpenses).toBe(0)
    expect(s.unresolvedItems.find((i) => i.key === 'loan:a')!.status).toBe('unknown')
  })

  it('이자·수수료 미입력은 0원, 미확정은 제외하고 알린다', () => {
    const r = calculateLoan(loan('a', 1_000 * M, 100 * M, { interest: 'unknown', fees: null }))
    expect(r.interestAndFees).toBe(0)
    expect(r.issues).toEqual(['costUnknown'])
  })

  it('저장된 잘못된 값(음수·소수·문자·잘못된 날짜·알 수 없는 종류)은 보정', () => {
    const s = sanitizeLoanSettlement({
      mode: 'detailed',
      loans: [
        {
          id: 'x',
          name: 'n'.repeat(100),
          kind: 'mortgage',
          principalBalance: -1,
          repayPrincipal: 1.5,
          interest: 'abc',
          fees: 'unknown',
          repayDate: '2026-13-45',
          condition: 'whatever',
        },
        { id: 'x' },
        'broken',
      ],
    })!
    expect(s.loans).toHaveLength(2)
    expect(s.loans[0]).toMatchObject({
      kind: 'other',
      principalBalance: null,
      repayPrincipal: null,
      interest: null,
      fees: 'unknown',
      repayDate: null,
      condition: 'unconfirmed',
    })
    expect(s.loans[0].name).toHaveLength(40)
    expect(new Set(s.loans.map((l) => l.id)).size).toBe(2) // 중복 id 보정
  })

  it('알 수 없는 형식이면 기존 방식으로 돌아간다', () => {
    expect(sanitizeLoanSettlement(null)).toBeUndefined()
    const raw = JSON.parse(JSON.stringify(createDemoState()))
    raw.inputs.loanSettlement = 'broken'
    const s = sanitizeState(raw)!
    expect(s.inputs.loanSettlement).toBeUndefined()
    expect(s.inputs.expenses.loanRepayment).toBe(1_500 * M)
  })
})
