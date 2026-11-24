import { describe, expect, it } from 'vitest'
import { createEmptyInputs } from '../data/defaults'
import { createDemoState } from '../data/demoData'
import { createLocalStorageRepository, sanitizeState } from '../services/financeStorage'
import type { CashFlowEvent } from '../types/cashflow'
import type { DepositSettlement } from '../types/deposit'
import type { FinanceInputs } from '../types/finance'
import type { LoanEntry } from '../types/loan'
import {
  buildCashFlowEvents,
  isValidDateString,
  sanitizeCashFlowSchedule,
  simulateCashFlow,
  startBalanceOf,
  todayInSeoul,
} from '../utils/cashFlow'
import { createEmptyDepositSettlement } from '../utils/depositSettlement'
import { calculateFinance } from '../utils/financeCalculator'
import { createLoanEntry } from '../utils/loanSettlement'
import { calculateScenarios, createDefaultScenarioSettings } from '../utils/scenarioCalculator'

const M = 10_000
const profile = () => createDemoState().profile

const depositA = (): DepositSettlement => ({
  ...createEmptyDepositSettlement(),
  mode: 'detailed',
  contractDeposit: 2_000 * M,
  deductions: { unpaidRent: 150 * M, unpaidMaintenance: 30 * M, restoration: 200 * M, other: 0 },
})
const loanA = (extra: Partial<LoanEntry> = {}): LoanEntry => ({
  ...createLoanEntry('a'),
  principalBalance: 3_000 * M,
  repayPrincipal: 1_000 * M,
  ...extra,
})

/** 예시 시나리오: 시작 500만, 대출 상환 1,000만(1/31), 보증금 1,620만 반환(2/28) */
function exampleInputs(depositDate = '2027-02-28'): FinanceInputs {
  const inputs = createEmptyInputs()
  inputs.assets.cash = 500 * M
  inputs.depositSettlement = depositA()
  inputs.loanSettlement = { mode: 'detailed', loans: [loanA({ repayDate: '2027-01-31' })] }
  inputs.cashFlow = { asOfDate: '2027-01-01', dates: { depositReturn: depositDate }, completed: {} }
  return inputs
}

function simulate(inputs: FinanceInputs, asOf = inputs.cashFlow?.asOfDate ?? '2027-01-01') {
  const summary = calculateFinance(profile(), inputs)
  const events = buildCashFlowEvents(summary, inputs, { asOfDate: asOf })
  return { summary, events, sim: simulateCashFlow(events, startBalanceOf(summary), asOf) }
}

const ev = (id: string, direction: 'in' | 'out', amount: number, date: string): CashFlowEvent => ({
  id,
  sourceId: id,
  label: id,
  kind: direction === 'in' ? 'asset' : 'expense',
  direction,
  amount,
  date,
  confirmed: true,
  status: 'scheduled',
  dateRef: { type: 'schedule', key: id },
})

describe('1~4. 정산 금액 (기존 계산 재사용)', () => {
  it('1. 보증금 2,000만 − 공제 380만 = 반환 1,620만, 현금흐름에도 1,620만 유입 1건', () => {
    const { summary, events } = simulate(exampleInputs())
    expect(summary.depositSettlement!.result.expectedReturn).toBe(1_620 * M)
    const deposit = events.filter((e) => e.kind === 'deposit')
    expect(deposit).toHaveLength(1)
    expect(deposit[0]).toMatchObject({ direction: 'in', amount: 1_620 * M, date: '2027-02-28', status: 'scheduled' })
  })

  it('2. 보증금에서 공제한 비용은 별도 유출 이벤트가 없다 (지출 입력이 있어도 공제분 제외)', () => {
    const inputs = exampleInputs()
    inputs.expenses.demolition = 700 * M // 원상복구 200만은 보증금 공제와 겹침
    inputs.expenses.unpaidRent = 180 * M // 임대료·관리비 180만 전액 보증금 공제와 겹침
    inputs.depositSettlement!.overlapDecisions = { restoration: 'sameCost', rent: 'sameCost' }
    const { events } = simulate(inputs)
    expect(events.find((e) => e.id === 'demolition')!.amount).toBe(500 * M) // 현금 지급분만
    expect(events.find((e) => e.id === 'unpaidRent')).toBeUndefined() // 전부 보증금에서 공제 → 현금 이동 없음
    // 공제 항목 자체(미납 임대료·관리비 등)는 유출 이벤트로 만들지 않는다
    expect(events.filter((e) => e.direction === 'out').map((e) => e.id)).toEqual(['demolition', 'loan:a:principal'])
  })

  it('3. 대출 원금 3,000만 − 상환 1,000만 = 잔여 2,000만, 잔여 원금은 현금흐름 이벤트가 아니다', () => {
    const { summary, events } = simulate(exampleInputs())
    expect(summary.remainingLoan).toBe(2_000 * M)
    const loanEvents = events.filter((e) => e.kind === 'loan')
    expect(loanEvents.map((e) => e.amount)).toEqual([1_000 * M]) // 이자·수수료 0원 → 이벤트 없음
  })

  it('4. 기존 수동 대출 상환액(1,500만)은 대출 정산을 쓰면 현금흐름에 들어가지 않는다', () => {
    const inputs = exampleInputs()
    inputs.expenses.loanRepayment = 1_500 * M
    inputs.cashFlow!.dates.loanRepayment = '2027-01-15'
    const { events } = simulate(inputs)
    expect(events.find((e) => e.id === 'loanRepayment')).toBeUndefined()
    expect(events.filter((e) => e.direction === 'out').reduce((a, e) => a + (e.amount ?? 0), 0)).toBe(1_000 * M)
  })
})

describe('5~7. 날짜별 잔액', () => {
  it('5. 시작 500만 → 1/31 대출 1,000만 상환 → 2/28 보증금 1,620만 → 최저 −500만, 최종 1,120만', () => {
    const { sim } = simulate(exampleInputs())
    expect(sim.startBalance).toBe(500 * M)
    expect(sim.days.map((d) => [d.date, d.closingBalance])).toEqual([
      ['2027-01-31', -500 * M],
      ['2027-02-28', 1_120 * M],
    ])
    expect(sim.minBalance).toBe(-500 * M)
    expect(sim.minDate).toBe('2027-01-31')
    expect(sim.endBalance).toBe(1_120 * M)
    expect(sim.firstShortageDate).toBe('2027-01-31')
    expect(sim.maxShortage).toBe(500 * M)
    expect(sim.shortageRanges).toEqual([{ start: '2027-01-31', end: '2027-02-28' }])
  })

  it('최종 잔액은 모든 항목에 날짜가 있으면 대시보드 잔여 현금과 같다 (금액 기준 일치)', () => {
    const { summary, sim } = simulate(exampleInputs())
    expect(sim.endBalance).toBe(summary.netCash)
  })

  it('6. 보증금 반환일을 대출 상환일보다 앞당기면 자금 부족이 사라진다', () => {
    const { sim } = simulate(exampleInputs('2027-01-15'))
    expect(sim.days.map((d) => d.closingBalance)).toEqual([2_120 * M, 1_120 * M])
    expect(sim.firstShortageDate).toBeNull()
    expect(sim.maxShortage).toBe(0)
    expect(sim.minBalance).toBe(500 * M)
    expect(sim.endBalance).toBe(1_120 * M)
  })

  it('7. 같은 날 여러 유입·유출은 일별로 합산한다', () => {
    const sim = simulateCashFlow(
      [ev('a', 'in', 300 * M, '2027-03-01'), ev('b', 'out', 200 * M, '2027-03-01'), ev('c', 'out', 400 * M, '2027-03-01'), ev('d', 'in', 50 * M, '2027-03-02')],
      100 * M,
      '2027-03-01',
    )
    expect(sim.days).toHaveLength(2)
    expect(sim.days[0]).toMatchObject({ inflow: 300 * M, outflow: 600 * M, net: -300 * M, openingBalance: 100 * M, closingBalance: -200 * M })
    expect(sim.days[0].events).toHaveLength(3)
    expect(sim.days[1].closingBalance).toBe(-150 * M)
  })

  it('7. 같은 날 순서를 모르면 일말 잔액이 0 이상일 때 일중 부족을 확정하지 않는다', () => {
    const sim = simulateCashFlow([ev('in', 'in', 500 * M, '2027-03-01'), ev('out', 'out', 500 * M, '2027-03-01')], 100 * M, '2027-03-01')
    expect(sim.days[0].closingBalance).toBe(100 * M)
    expect(sim.days[0].intradayShortagePossible).toBe(true)
    expect(sim.firstShortageDate).toBeNull()
  })

  it('입력이 같으면 결과가 같다', () => {
    const inputs = exampleInputs()
    expect(simulate(inputs).sim).toEqual(simulate(inputs).sim)
  })
})

describe('8. 날짜·금액 미확정은 임의로 계산하지 않는다', () => {
  it('날짜가 없으면 폐업일에 배치하지 않고 날짜 미확정으로 제외', () => {
    const inputs = exampleInputs()
    inputs.cashFlow!.dates = {}
    const { sim, events } = simulate(inputs)
    expect(events.find((e) => e.kind === 'deposit')!.status).toBe('undated')
    expect(sim.days.map((d) => d.date)).toEqual(['2027-01-31'])
    expect(sim.excluded.map((e) => e.id)).toContain('depositReturn')
    expect(sim.isEstimateOnly).toBe(true)
  })

  it('금액 미확정은 날짜가 있어도 제외', () => {
    const inputs = exampleInputs()
    inputs.loanSettlement!.loans[0].repayPrincipal = 'unknown'
    const { sim, events } = simulate(inputs)
    expect(events.find((e) => e.id === 'loan:a:principal')!.status).toBe('amountUnknown')
    expect(sim.days.map((d) => d.date)).toEqual(['2027-02-28'])
  })

  it('빈칸(미입력) 항목은 이벤트를 만들지 않는다', () => {
    const { events } = simulate(exampleInputs())
    expect(events.some((e) => e.id === 'receivables')).toBe(false)
  })

  it('기준일 이전 거래는 반영 여부를 확인할 때까지 제외, 반영 완료로 표시하면 시작 잔액과 이중 계산하지 않는다', () => {
    const inputs = exampleInputs()
    inputs.cashFlow!.asOfDate = '2027-02-01' // 대출 상환(1/31)은 기준일 이전
    let r = simulate(inputs)
    expect(r.events.find((e) => e.id === 'loan:a:principal')!.status).toBe('beforeAsOf')
    expect(r.sim.days.map((d) => d.date)).toEqual(['2027-02-28'])
    inputs.cashFlow!.completed = { 'loan:a:principal': true }
    r = simulate(inputs)
    expect(r.events.find((e) => e.id === 'loan:a:principal')!.status).toBe('completed')
    expect(r.sim.isEstimateOnly).toBe(false)
  })

  it('시작 현금이 미입력이면 0원으로 계산하되 표시한다', () => {
    const inputs = exampleInputs()
    inputs.assets.cash = null
    const { sim } = simulate(inputs)
    expect(sim.startBalanceKnown).toBe(false)
    expect(sim.isEstimateOnly).toBe(true)
  })

  it('지급 미확정 지원금은 별도 표시만 하고 계산하지 않는다', () => {
    const inputs = exampleInputs()
    const summary = calculateFinance(profile(), inputs)
    const events = buildCashFlowEvents(summary, inputs, {
      asOfDate: '2027-01-01',
      integrations: {
        disposalItems: [],
        subsidies: [{ programId: 'p', programName: 'x', expectedAmount: 100 * M, status: 'eligible', receivedAmount: null }],
      },
    })
    const potential = events.find((e) => e.id === 'subsidyPotential')!
    expect(potential.status).toBe('amountUnknown')
    expect(potential.confirmed).toBe(false)
  })
})

describe('9. 대시보드·시나리오 연동', () => {
  it('현금흐름 기능은 기존 재무 계산 결과를 바꾸지 않는다', () => {
    const inputs = exampleInputs()
    const without = { ...inputs, cashFlow: undefined }
    expect(calculateFinance(profile(), inputs)).toEqual(calculateFinance(profile(), without))
  })

  it('시나리오 선택 시 시나리오 변수만 바뀌고 대출 원금은 그대로', () => {
    const inputs = exampleInputs()
    inputs.assets.equipmentSale = 600 * M
    inputs.cashFlow!.dates.equipmentSale = '2027-02-10'
    const summary = calculateFinance(profile(), inputs)
    const conservative = calculateScenarios(summary, createDefaultScenarioSettings()).find((s) => s.key === 'conservative')!
    const events = buildCashFlowEvents(summary, inputs, { asOfDate: '2027-01-01', scenarioValues: conservative.values })
    expect(events.find((e) => e.id === 'equipmentSale')!.amount).toBe(420 * M) // 600만 × 0.7
    expect(events.find((e) => e.id === 'loan:a:principal')!.amount).toBe(1_000 * M)
    const sim = simulateCashFlow(events, startBalanceOf(summary), '2027-01-01')
    expect(sim.endBalance).toBe(conservative.netCash)
  })
})

describe('10~11. 저장·날짜 처리', () => {
  it('10. 이전 저장 데이터(현금흐름·costDate 없음)를 불러와도 금액이 그대로고 오류가 없다', () => {
    const legacy = JSON.parse(JSON.stringify(createDemoState()))
    const s = sanitizeState(legacy)!
    expect(s.inputs.cashFlow).toBeUndefined()
    expect(s.inputs.assets).toEqual(legacy.inputs.assets)
    expect(s.inputs.expenses).toEqual(legacy.inputs.expenses)
    const summary = calculateFinance(s.profile, s.inputs)
    const events = buildCashFlowEvents(summary, s.inputs, { asOfDate: '2026-11-23' })
    expect(events.every((e) => e.status === 'undated' || e.status === 'amountUnknown')).toBe(true)
  })

  it('11. 날짜·정산 방식·반영 여부를 저장 후 그대로 불러온다', async () => {
    const map = new Map<string, string>()
    const storage = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k) }
    const state = createDemoState()
    state.inputs = exampleInputs()
    state.inputs.depositSettlement!.overlapDecisions = { restoration: 'separateCash' }
    state.inputs.loanSettlement!.loans[0].costDate = '2027-02-05'
    state.inputs.cashFlow!.completed = { equipmentSale: true }
    const repo = createLocalStorageRepository(storage)
    await repo.save(state)
    expect((await repo.load())!.inputs).toEqual(state.inputs)
  })

  it('잘못된 날짜는 버리고 임의 날짜로 바꾸지 않는다', () => {
    const s = sanitizeCashFlowSchedule({
      asOfDate: '2027-02-30',
      dates: { depositReturn: '2027-13-01', equipmentSale: '2027-02-28', 'bad key!': '2027-01-01' },
      completed: { equipmentSale: 'yes', receivables: true },
    })!
    expect(s).toEqual({ asOfDate: null, dates: { equipmentSale: '2027-02-28' }, completed: { receivables: true } })
    expect(sanitizeCashFlowSchedule('x')).toBeUndefined()
  })

  it('한국 시간 기준 날짜 (UTC로는 전날인 시각도 서울 날짜로)', () => {
    // 2027-01-31 00:30 KST = 2027-01-30 15:30 UTC
    expect(todayInSeoul(new Date('2027-01-30T15:30:00Z'))).toBe('2027-01-31')
    expect(todayInSeoul(new Date('2027-01-31T14:59:00Z'))).toBe('2027-01-31')
    expect(isValidDateString('2028-02-29')).toBe(true)
    expect(isValidDateString('2027-02-29')).toBe(false)
  })
})
