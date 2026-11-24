import { describe, expect, it } from 'vitest'
import { createDemoState } from '../data/demoData'
import { calculateFinance } from '../utils/financeCalculator'
import {
  calculateScenarios,
  createDefaultScenarioSettings,
  findBreakEvenConditions,
  rankVariableImpact,
} from '../utils/scenarioCalculator'

const demo = createDemoState()
const summary = calculateFinance(demo.profile, demo.inputs)

describe('calculateScenarios', () => {
  it('기본 시나리오는 재무 계산 결과와 동일하다', () => {
    const base = calculateScenarios(summary, createDefaultScenarioSettings()).find((r) => r.key === 'base')!
    expect(base.netCash).toBe(summary.netCash)
    expect(base.diffFromBase).toBe(0)
  })

  it('낙관 > 기본 > 보수 순서', () => {
    const [opt, base, con] = calculateScenarios(summary, createDefaultScenarioSettings())
    expect(opt.netCash).toBeGreaterThan(base.netCash)
    expect(con.netCash).toBeLessThan(base.netCash)
  })

  it('직접 지정한 금액(fixed)을 반영하면 결과가 즉시 바뀐다', () => {
    const settings = createDefaultScenarioSettings()
    settings.conservative.demolition = { mode: 'fixed', amount: 20_000_000 }
    const con = calculateScenarios(summary, settings).find((r) => r.key === 'conservative')!
    expect(con.values.demolition).toBe(20_000_000)
    // 철거비 7,000,000 → 20,000,000 (+13,000,000) 외 다른 변수는 프리셋 비율
    const other = createDefaultScenarioSettings()
    const conDefault = calculateScenarios(summary, other).find((r) => r.key === 'conservative')!
    expect(conDefault.netCash - con.netCash).toBe(20_000_000 - Math.round(7_000_000 * 1.3))
  })

  it('음수 금액은 0으로 보정한다', () => {
    const settings = createDefaultScenarioSettings()
    settings.optimistic.otherExpense = { mode: 'fixed', amount: -100 }
    expect(calculateScenarios(summary, settings)[0].values.otherExpense).toBe(0)
  })
})

describe('영향도 및 손익분기 조건', () => {
  it('변동폭이 큰 순으로 정렬한다', () => {
    const impacts = rankVariableImpact(calculateScenarios(summary, createDefaultScenarioSettings()))
    for (let i = 1; i < impacts.length; i++) expect(impacts[i - 1].swing).toBeGreaterThanOrEqual(impacts[i].swing)
    // 데모: 철거비 7,000,000 × (1.3-0.8) = 3,500,000 이 가장 큼
    expect(impacts[0].variable).toBe('demolition')
  })

  it('잔여 현금이 0이 되는 경계값', () => {
    const conds = findBreakEvenConditions(summary)
    const demolition = conds.find((c) => c.variable === 'demolition')!
    expect(demolition.threshold).toBe(7_000_000 + summary.netCash)
    const inventory = conds.find((c) => c.variable === 'inventorySale')!
    // 재고 수익이 0원이 되어도 음수가 되지 않으면 null
    expect(inventory.threshold).toBeNull()
  })
})
