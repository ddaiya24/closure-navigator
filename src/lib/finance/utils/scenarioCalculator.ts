import type { FinanceSummary } from '../types/finance'
import type {
  AdjustableScenarioKey,
  BreakEvenCondition,
  ScenarioAdjustment,
  ScenarioResult,
  ScenarioSettings,
  ScenarioVariable,
  VariableImpact,
} from '../types/scenario'

export const SCENARIO_VARIABLES: { key: ScenarioVariable; label: string; direction: 'income' | 'expense' }[] = [
  { key: 'equipmentSale', label: '집기·시설 처분 수익', direction: 'income' },
  { key: 'inventorySale', label: '재고 처분 수익', direction: 'income' },
  { key: 'demolition', label: '철거·원상복구 비용', direction: 'expense' },
  { key: 'contractPenalty', label: '계약 해지 위약금', direction: 'expense' },
  { key: 'otherExpense', label: '기타 비용', direction: 'expense' },
]

export const SCENARIO_LABELS = {
  optimistic: '낙관적',
  base: '기본',
  conservative: '보수적',
} as const

/**
 * 프리셋 비율 — 통계적 예측이 아닌 '임의 가정'이다.
 * 낙관: 수익 +20%, 비용 −20% / 보수: 수익 −30%, 비용 +30%
 */
export const PRESET_RATIOS: Record<AdjustableScenarioKey, { income: number; expense: number }> = {
  optimistic: { income: 1.2, expense: 0.8 },
  conservative: { income: 0.7, expense: 1.3 },
}

export function createDefaultScenarioSettings(): ScenarioSettings {
  const build = (key: AdjustableScenarioKey) =>
    Object.fromEntries(
      SCENARIO_VARIABLES.map((v) => [v.key, { mode: 'ratio', ratio: PRESET_RATIOS[key][v.direction] }]),
    ) as Record<ScenarioVariable, ScenarioAdjustment>
  return { optimistic: build('optimistic'), conservative: build('conservative') }
}

/** 기본 시나리오 값: 재무 계산 결과에서 해당 항목 금액 (미확정·미입력은 0) */
export function getBaseValues(summary: FinanceSummary): Record<ScenarioVariable, number> {
  const all = [...summary.assetItems, ...summary.expenseItems]
  return Object.fromEntries(
    SCENARIO_VARIABLES.map((v) => [v.key, all.find((i) => i.key === v.key)?.amount ?? 0]),
  ) as Record<ScenarioVariable, number>
}

export function resolveAdjustment(adj: ScenarioAdjustment, baseValue: number): number {
  if (adj.mode === 'fixed') return Math.max(0, Math.round(adj.amount))
  return Math.max(0, Math.round(baseValue * adj.ratio))
}

function buildResult(
  key: ScenarioResult['key'],
  values: Record<ScenarioVariable, number>,
  base: Record<ScenarioVariable, number>,
  summary: FinanceSummary,
): ScenarioResult {
  let assetDelta = 0
  let expenseDelta = 0
  for (const v of SCENARIO_VARIABLES) {
    const delta = values[v.key] - base[v.key]
    if (v.direction === 'income') assetDelta += delta
    else expenseDelta += delta
  }
  const totalAssets = summary.totalAssets + assetDelta
  const totalExpenses = summary.totalExpenses + expenseDelta
  const netCash = totalAssets - totalExpenses
  return {
    key,
    label: SCENARIO_LABELS[key],
    values,
    totalAssets,
    totalExpenses,
    netCash,
    diffFromBase: netCash - summary.netCash,
  }
}

/** 낙관 · 기본 · 보수 세 시나리오 계산 */
export function calculateScenarios(summary: FinanceSummary, settings: ScenarioSettings): ScenarioResult[] {
  const base = getBaseValues(summary)
  const resolve = (key: AdjustableScenarioKey) =>
    Object.fromEntries(
      SCENARIO_VARIABLES.map((v) => [v.key, resolveAdjustment(settings[key][v.key], base[v.key])]),
    ) as Record<ScenarioVariable, number>

  return [
    buildResult('optimistic', resolve('optimistic'), base, summary),
    buildResult('base', base, base, summary),
    buildResult('conservative', resolve('conservative'), base, summary),
  ]
}

/** 어떤 변수가 결과에 가장 큰 영향을 주는지 (낙관~보수 변동폭 기준, 큰 순) */
export function rankVariableImpact(results: ScenarioResult[]): VariableImpact[] {
  const opt = results.find((r) => r.key === 'optimistic')!
  const con = results.find((r) => r.key === 'conservative')!
  return SCENARIO_VARIABLES.map((v) => ({
    variable: v.key,
    label: v.label,
    direction: v.direction,
    swing: Math.abs(opt.values[v.key] - con.values[v.key]),
  })).sort((a, b) => b.swing - a.swing)
}

/**
 * 잔여 현금이 음수가 되는(또는 0원이 되는) 조건.
 * 다른 항목은 기본값으로 고정하고 한 항목만 움직였을 때의 경계값을 계산한다.
 */
export function findBreakEvenConditions(summary: FinanceSummary): BreakEvenCondition[] {
  const base = getBaseValues(summary)
  const net = summary.netCash
  return SCENARIO_VARIABLES.map((v) => {
    const baseValue = base[v.key]
    // 수익 항목: value - baseValue + net = 0 → value = baseValue - net
    // 비용 항목: -(value - baseValue) + net = 0 → value = baseValue + net
    const raw = v.direction === 'income' ? baseValue - net : baseValue + net
    return {
      variable: v.key,
      label: v.label,
      direction: v.direction,
      baseValue,
      threshold: raw < 0 ? null : raw,
    }
  })
}
