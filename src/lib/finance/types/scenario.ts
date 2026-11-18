export type ScenarioKey = 'optimistic' | 'base' | 'conservative'
export type AdjustableScenarioKey = Exclude<ScenarioKey, 'base'>

export type ScenarioVariable = 'equipmentSale' | 'inventorySale' | 'demolition' | 'contractPenalty' | 'otherExpense'

/**
 * 시나리오 조정값
 * - ratio: 기본 시나리오 값 × ratio (기본값이 바뀌면 자동으로 따라감)
 * - fixed: 사용자가 직접 지정한 금액
 */
export type ScenarioAdjustment = { mode: 'ratio'; ratio: number } | { mode: 'fixed'; amount: number }

export type ScenarioSettings = Record<AdjustableScenarioKey, Record<ScenarioVariable, ScenarioAdjustment>>

export interface ScenarioResult {
  key: ScenarioKey
  label: string
  values: Record<ScenarioVariable, number>
  totalAssets: number
  totalExpenses: number
  netCash: number
  diffFromBase: number
}

export interface VariableImpact {
  variable: ScenarioVariable
  label: string
  direction: 'income' | 'expense'
  /** 낙관~보수 시나리오 사이 잔여 현금 변동폭 */
  swing: number
}

export interface BreakEvenCondition {
  variable: ScenarioVariable
  label: string
  direction: 'income' | 'expense'
  baseValue: number
  /**
   * 다른 항목을 기본값으로 고정했을 때 잔여 현금이 0원이 되는 값.
   * null 이면 이 항목만으로는 경계에 도달하지 않음.
   */
  threshold: number | null
}
