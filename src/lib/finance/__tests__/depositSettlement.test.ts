import { describe, expect, it } from 'vitest'
import { createEmptyInputs } from '../data/defaults'
import { createDemoState } from '../data/demoData'
import { createLocalStorageRepository, sanitizeState } from '../services/financeStorage'
import type { DepositSettlement } from '../types/deposit'
import type { BusinessProfile, FinanceInputs } from '../types/finance'
import {
  calculateDepositSettlement,
  createEmptyDepositSettlement,
  resolveDepositOverlaps,
  sanitizeDepositSettlement,
  switchDepositMode,
} from '../utils/depositSettlement'
import { calculateFinance } from '../utils/financeCalculator'
import { calculateScenarios, createDefaultScenarioSettings } from '../utils/scenarioCalculator'

const M = 10_000 // 만원

function settlement(contract: DepositSettlement['contractDeposit'], d: Partial<DepositSettlement['deductions']> = {}): DepositSettlement {
  const base = createEmptyDepositSettlement()
  return { ...base, mode: 'detailed', contractDeposit: contract, deductions: { ...base.deductions, ...d } }
}

const CASE_A = () =>
  settlement(2_000 * M, { unpaidRent: 150 * M, unpaidMaintenance: 30 * M, restoration: 200 * M, other: 0 })

const profile = (): BusinessProfile => createDemoState().profile

function deepFreeze<T>(o: T): T {
  if (o && typeof o === 'object') {
    Object.values(o).forEach(deepFreeze)
    Object.freeze(o)
  }
  return o
}

function memoryStorage() {
  const map = new Map<string, string>()
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  }
}

describe('A~C. 보증금 정산 계산', () => {
  it('A. 보증금 2,000만 − (임대료 150만 + 관리비 30만 + 원상복구 200만 + 기타 0) = 1,620만', () => {
    const r = calculateDepositSettlement(CASE_A())
    expect(r.totalDeduction).toBe(380 * M)
    expect(r.expectedReturn).toBe(1_620 * M)
    expect(r.excessDeduction).toBe(0)
  })

  it('B. 공제액 0원(또는 미입력)이면 계약상 보증금 전액 반환', () => {
    const zero = calculateDepositSettlement(
      settlement(2_000 * M, { unpaidRent: 0, unpaidMaintenance: 0, restoration: 0, other: 0 }),
    )
    expect(zero.expectedReturn).toBe(2_000 * M)
    const blank = calculateDepositSettlement(settlement(2_000 * M))
    expect(blank.expectedReturn).toBe(2_000 * M)
    expect(blank.deductions.every((d) => d.status === 'empty')).toBe(true)
  })

  it('C. 공제액이 보증금을 넘으면 반환액 0원, 초과분은 추가 정산 가능 금액으로 분리', () => {
    const r = calculateDepositSettlement(settlement(300 * M, { unpaidRent: 200 * M, restoration: 250 * M }))
    expect(r.expectedReturn).toBe(0)
    expect(r.excessDeduction).toBe(150 * M)
    // 보증금 충당은 항목 순서대로: 임대료 200만 전액, 원상복구는 남은 100만만
    expect(r.deductions.find((d) => d.key === 'unpaidRent')!.coveredByDeposit).toBe(200 * M)
    expect(r.deductions.find((d) => d.key === 'restoration')!.coveredByDeposit).toBe(100 * M)
  })

  it('C. 반환액이 음수로 계산·저장되지 않는다', () => {
    const inputs = createEmptyInputs()
    inputs.depositSettlement = settlement(100 * M, { other: 500 * M })
    const line = calculateFinance(profile(), inputs).assetItems.find((i) => i.key === 'depositReturn')!
    expect(line.amount).toBe(0)
    expect(inputs.assets.depositReturn).toBeNull()
  })

  it('입력이 같으면 결과가 항상 같고 입력을 변경하지 않는다 (순수 함수)', () => {
    const s = deepFreeze(CASE_A())
    expect(calculateDepositSettlement(s)).toEqual(calculateDepositSettlement(s))
    const inputs = deepFreeze({ ...createDemoState().inputs, depositSettlement: CASE_A() } as FinanceInputs)
    expect(calculateFinance(profile(), inputs)).toEqual(calculateFinance(profile(), inputs))
  })
})

describe('D. 이중 차감 방지', () => {
  // 데모: 보증금 2,000만, 지출에 철거·원상복구 700만, 미지급 임대료·관리비 240만이 이미 입력됨
  function demoWithSettlement(decisions: DepositSettlement['overlapDecisions'] = {}) {
    const inputs = createDemoState().inputs
    inputs.depositSettlement = { ...CASE_A(), overlapDecisions: decisions }
    return inputs
  }

  it('확인 전에는 보증금으로 충당되는 금액만큼 지출에서 제외하고 확인 필요로 표시한다', () => {
    const inputs = demoWithSettlement()
    const s = calculateFinance(profile(), inputs)
    const demolition = s.expenseItems.find((i) => i.key === 'demolition')!
    const rent = s.expenseItems.find((i) => i.key === 'unpaidRent')!
    expect(demolition.amount).toBe(500 * M) // 700만 − 공제 200만
    expect(rent.amount).toBe(60 * M) // 240만 − (150만 + 30만)
    expect(demolition.adjustment).toEqual({ kind: 'depositOverlap', enteredAmount: 700 * M, excludedAmount: 200 * M, confirmed: false })
    expect(s.depositSettlement!.overlaps.map((o) => o.decision)).toEqual([null, null])
    // 사용자가 입력한 지출 값은 그대로
    expect(inputs.expenses.demolition).toBe(700 * M)
    expect(inputs.expenses.unpaidRent).toBe(240 * M)
  })

  it('같은 비용이면 잔여 현금이 기존 방식(보증금 총액 − 지출 1회)과 같다 — 두 번 빠지지 않음', () => {
    const legacy = calculateFinance(profile(), createDemoState().inputs)
    const s = calculateFinance(profile(), demoWithSettlement({ rent: 'sameCost', restoration: 'sameCost' }))
    expect(s.totalAssets).toBe(legacy.totalAssets - 380 * M)
    expect(s.totalExpenses).toBe(legacy.totalExpenses - 380 * M)
    expect(s.netCash).toBe(legacy.netCash)
  })

  it('별개 현금 지급으로 확인하면 지출 금액을 그대로 계산한다', () => {
    const legacy = calculateFinance(profile(), createDemoState().inputs)
    const s = calculateFinance(profile(), demoWithSettlement({ rent: 'separateCash', restoration: 'separateCash' }))
    expect(s.totalExpenses).toBe(legacy.totalExpenses)
    expect(s.netCash).toBe(legacy.netCash - 380 * M)
    expect(s.expenseItems.find((i) => i.key === 'demolition')!.adjustment).toBeUndefined()
  })

  it('지출이 없거나 공제가 없으면 중복 확인을 요구하지 않는다', () => {
    const r = calculateDepositSettlement(settlement(1_000 * M, { restoration: 100 * M }))
    const expenses = { ...createEmptyInputs().expenses, demolition: 0, unpaidRent: 50 * M }
    expect(resolveDepositOverlaps(r, expenses, {})).toEqual([])
  })

  it('보증금을 넘는 공제분은 보증금으로 충당되지 않으므로 지출에서 빼지 않는다', () => {
    const r = calculateDepositSettlement(settlement(100 * M, { restoration: 300 * M }))
    const expenses = { ...createEmptyInputs().expenses, demolition: 300 * M }
    const [o] = resolveDepositOverlaps(r, expenses, { restoration: 'sameCost' })
    expect(o.coveredAmount).toBe(100 * M)
    expect(o.excludedFromExpense).toBe(100 * M)
  })

  it('지출 금액보다 많이 제외하지 않는다', () => {
    const r = calculateDepositSettlement(settlement(1_000 * M, { restoration: 300 * M }))
    const expenses = { ...createEmptyInputs().expenses, demolition: 120 * M }
    expect(resolveDepositOverlaps(r, expenses, {})[0].excludedFromExpense).toBe(120 * M)
  })

  it('계약상 보증금이 미확정이면 충당액을 알 수 없으므로 지출을 줄이지 않는다', () => {
    const inputs = createDemoState().inputs
    inputs.depositSettlement = settlement('unknown', { restoration: 200 * M })
    const s = calculateFinance(profile(), inputs)
    expect(s.expenseItems.find((i) => i.key === 'demolition')!.amount).toBe(700 * M)
  })
})

describe('E. 저장 데이터 호환', () => {
  it('이전 버전 저장 데이터(보증금 정산 없음)는 금액 유실 없이 기존과 같은 결과', async () => {
    const legacy = JSON.parse(JSON.stringify(createDemoState()))
    delete legacy.inputs.depositSettlement
    const storage = memoryStorage()
    storage.setItem('closure-navigator:finance:v1', JSON.stringify(legacy))

    const loaded = (await createLocalStorageRepository(storage).load())!
    expect(loaded.inputs.assets).toEqual(legacy.inputs.assets)
    expect(loaded.inputs.expenses).toEqual(legacy.inputs.expenses)
    expect(loaded.inputs.depositSettlement).toBeUndefined()
    expect(calculateFinance(loaded.profile, loaded.inputs)).toEqual(calculateFinance(legacy.profile, legacy.inputs))
  })

  it('상세 정산 데이터도 저장 후 그대로 불러온다', async () => {
    const state = createDemoState()
    state.inputs.depositSettlement = { ...CASE_A(), otherNote: '청소비', overlapDecisions: { rent: 'sameCost' } }
    const repo = createLocalStorageRepository(memoryStorage())
    await repo.save(state)
    expect((await repo.load())!.inputs).toEqual(state.inputs)
  })

  it('상세 계산으로 전환하면 기존 보증금 값을 계약상 보증금으로 가져오고 기존 값은 유지한다', () => {
    const inputs = createDemoState().inputs
    inputs.depositSettlement = switchDepositMode(inputs.depositSettlement, 'detailed', inputs.assets.depositReturn)
    expect(inputs.depositSettlement.contractDeposit).toBe(2_000 * M)
    expect(inputs.assets.depositReturn).toBe(2_000 * M)
    // 이미 입력한 계약상 보증금은 덮어쓰지 않는다
    const again = switchDepositMode({ ...inputs.depositSettlement, contractDeposit: 1_500 * M }, 'detailed', 2_000 * M)
    expect(again.contractDeposit).toBe(1_500 * M)
  })

  it('직접 입력으로 되돌리면 기존 계산과 같다', () => {
    const inputs = createDemoState().inputs
    inputs.depositSettlement = { ...CASE_A(), mode: 'simple' }
    expect(calculateFinance(profile(), inputs)).toEqual(calculateFinance(profile(), createDemoState().inputs))
  })

  it('임대 사업장이 아니면 상세 정산을 적용하지 않는다', () => {
    const inputs = createDemoState().inputs
    inputs.depositSettlement = CASE_A()
    const s = calculateFinance({ ...profile(), isLeased: false }, inputs)
    expect(s.depositSettlement).toBeNull()
    expect(s.expenseItems.find((i) => i.key === 'demolition')!.amount).toBe(700 * M)
  })
})

describe('F. 입력 변경 → 대시보드·시나리오 즉시 반영', () => {
  it('공제액을 바꾸면 회수 자금과 세 시나리오의 잔여 현금이 같은 만큼 바뀐다', () => {
    const settings = createDefaultScenarioSettings()
    const run = (restoration: number) => {
      const inputs = createEmptyInputs()
      inputs.assets.cash = 1_000 * M
      inputs.depositSettlement = settlement(2_000 * M, { restoration })
      const summary = calculateFinance(profile(), inputs)
      return { summary, scenarios: calculateScenarios(summary, settings) }
    }
    const before = run(0)
    const after = run(300 * M)
    expect(after.summary.totalAssets - before.summary.totalAssets).toBe(-300 * M)
    expect(after.summary.assetItems.find((i) => i.key === 'depositReturn')!.amount).toBe(1_700 * M)
    after.scenarios.forEach((s, i) => expect(s.netCash - before.scenarios[i].netCash).toBe(-300 * M))
  })

  it('시나리오의 철거·원상복구 기본값은 중복 제외 후 금액을 쓴다', () => {
    const inputs = createDemoState().inputs
    inputs.depositSettlement = CASE_A()
    const summary = calculateFinance(profile(), inputs)
    const base = calculateScenarios(summary, createDefaultScenarioSettings()).find((s) => s.key === 'base')!
    expect(base.values.demolition).toBe(500 * M)
    expect(base.netCash).toBe(summary.netCash)
  })
})

describe('G. 빈 값·미확정·잘못된 입력', () => {
  it('계약상 보증금 미입력이면 반환액을 계산하지 않고 미입력으로 표시', () => {
    const inputs = createEmptyInputs()
    inputs.depositSettlement = settlement(null, { restoration: 100 * M })
    const s = calculateFinance(profile(), inputs)
    const line = s.assetItems.find((i) => i.key === 'depositReturn')!
    expect(line.amount).toBeNull()
    expect(line.status).toBe('empty')
    expect(s.unresolvedItems.some((i) => i.key === 'depositReturn')).toBe(true)
  })

  it('계약상 보증금 미확정은 0원과 구분된다', () => {
    const r = calculateDepositSettlement(settlement('unknown'))
    expect(r.expectedReturn).toBeNull()
    expect(r.contractStatus).toBe('unknown')
    const zero = calculateDepositSettlement(settlement(0))
    expect(zero.expectedReturn).toBe(0)
    expect(zero.contractStatus).toBe('entered')
  })

  it('미확정 공제 항목은 0원으로 보지 않고 제외하며 반영되지 않은 항목으로 알린다', () => {
    const inputs = createEmptyInputs()
    inputs.depositSettlement = settlement(2_000 * M, { unpaidRent: 'unknown', restoration: 100 * M })
    const s = calculateFinance(profile(), inputs)
    expect(s.depositSettlement!.result.hasUnknownDeduction).toBe(true)
    expect(s.depositSettlement!.result.expectedReturn).toBe(1_900 * M)
    expect(s.unresolvedItems.some((i) => i.key === 'depositDeductionUnknown')).toBe(true)
    expect(s.confidence).not.toBe('complete')
  })

  it('저장된 잘못된 값(음수·소수·문자·NaN)은 미입력으로 보정한다', () => {
    const raw = {
      mode: 'detailed',
      contractDeposit: -100,
      deductions: { unpaidRent: 12.5, unpaidMaintenance: 'abc', restoration: Number.NaN, other: 'unknown' },
      otherNote: 'x'.repeat(100),
      overlapDecisions: { rent: 'maybe', restoration: 'sameCost' },
    }
    const s = sanitizeDepositSettlement(JSON.parse(JSON.stringify(raw)))!
    expect(s.contractDeposit).toBeNull()
    expect(s.deductions).toEqual({ unpaidRent: null, unpaidMaintenance: null, restoration: null, other: 'unknown' })
    expect(s.otherNote).toHaveLength(40)
    expect(s.overlapDecisions).toEqual({ restoration: 'sameCost' })
  })

  it('알 수 없는 형식이면 기존 방식(정산 없음)으로 돌아간다', () => {
    expect(sanitizeDepositSettlement(undefined)).toBeUndefined()
    expect(sanitizeDepositSettlement('broken')).toBeUndefined()
    const raw = JSON.parse(JSON.stringify(createDemoState()))
    raw.inputs.depositSettlement = 42
    expect(sanitizeState(raw)!.inputs.depositSettlement).toBeUndefined()
    expect(sanitizeState(raw)!.inputs.assets.depositReturn).toBe(2_000 * M)
  })
})
