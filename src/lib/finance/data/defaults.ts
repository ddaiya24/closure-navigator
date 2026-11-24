import type { BusinessProfile, FinanceInputs } from '../types/finance'
import type { FinanceState } from '../services/financeStorage'
import { createDefaultScenarioSettings } from '../utils/scenarioCalculator'

export function createEmptyProfile(): BusinessProfile {
  return {
    businessType: 'individual',
    taxType: 'unknown',
    industry: '',
    closureDate: null,
    hasEmployees: null,
    isLeased: null,
  }
}

export function createEmptyInputs(): FinanceInputs {
  return {
    assets: { cash: null, depositReturn: null, equipmentSale: null, inventorySale: null, receivables: null },
    expenses: {
      loanRepayment: null,
      demolition: null,
      unpaidRent: null,
      employeeSettlement: null,
      contractPenalty: null,
      otherExpense: null,
      estimatedTax: null,
    },
    remainingLoan: null,
    actualRecovered: {},
    equipmentSource: 'manual',
  }
}

export function createEmptyState(): FinanceState {
  return {
    version: 1,
    profile: createEmptyProfile(),
    inputs: createEmptyInputs(),
    scenarios: createDefaultScenarioSettings(),
    checklist: {},
    integrations: { disposalItems: [], subsidies: [] },
    displayUnit: 'won',
    isDemo: false,
    updatedAt: new Date().toISOString(),
  }
}
