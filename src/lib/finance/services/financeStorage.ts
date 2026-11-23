import { createEmptyState } from '../data/defaults'
import type { BusinessProfile, DisplayUnit, FinanceInputs, MoneyInput } from '../types/finance'
import type { IntegrationData } from '../types/integrations'
import type { ScenarioSettings } from '../types/scenario'
import type { TaxChecklistState } from '../types/tax'
import { sanitizeDepositSettlement } from '../utils/depositSettlement'
import { sanitizeLoanSettlement } from '../utils/loanSettlement'
import { sanitizeCashFlowSchedule } from '../utils/cashFlow'

export interface FinanceState {
  version: 1
  profile: BusinessProfile
  inputs: FinanceInputs
  scenarios: ScenarioSettings
  checklist: TaxChecklistState
  /** 단독 테스트용 연동 데이터 (통합 시에는 props로 주입된 값이 우선) */
  integrations: IntegrationData
  displayUnit: DisplayUnit
  isDemo: boolean
  updatedAt: string
}

/**
 * 저장소 인터페이스.
 * 지금은 localStorage 구현을 쓰지만, 같은 인터페이스로 Supabase·Neon(PostgreSQL) API
 * 구현체를 만들어 교체하면 된다. (비동기 시그니처 유지)
 */
export interface FinanceRepository {
  load(): Promise<FinanceState | null>
  save(state: FinanceState): Promise<void>
  clear(): Promise<void>
}

export const STORAGE_KEY = 'closure-navigator:finance:v1'

const isMoney = (v: unknown): v is MoneyInput =>
  v === null || v === 'unknown' || (typeof v === 'number' && Number.isFinite(v) && v >= 0)

function sanitizeMoneyRecord<K extends string>(defaults: Record<K, MoneyInput>, raw: unknown): Record<K, MoneyInput> {
  const out = { ...defaults }
  if (raw && typeof raw === 'object') {
    for (const key of Object.keys(defaults) as K[]) {
      const v = (raw as Record<string, unknown>)[key]
      if (isMoney(v)) out[key] = v
    }
  }
  return out
}

/**
 * 저장된 데이터를 현재 스키마에 맞게 보정한다.
 * 손상되었거나 알 수 없는 값은 기본값으로 대체한다.
 */
export function sanitizeState(raw: unknown): FinanceState | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Partial<FinanceState>
  if (r.version !== 1) return null
  const d = createEmptyState()
  const rawInputs = (r.inputs ?? {}) as Partial<FinanceInputs>
  return {
    ...d,
    profile: { ...d.profile, ...(r.profile ?? {}) },
    inputs: {
      assets: sanitizeMoneyRecord(d.inputs.assets, rawInputs.assets),
      expenses: sanitizeMoneyRecord(d.inputs.expenses, rawInputs.expenses),
      remainingLoan: isMoney(rawInputs.remainingLoan) ? rawInputs.remainingLoan : null,
      actualRecovered: rawInputs.actualRecovered ?? {},
      equipmentSource: rawInputs.equipmentSource === 'photo' ? 'photo' : 'manual',
      // 이전 버전 데이터에는 없으므로 undefined → 기존 단일 보증금 입력 방식 유지
      depositSettlement: sanitizeDepositSettlement(rawInputs.depositSettlement),
      // 이전 버전 데이터에는 없으므로 undefined → 기존 대출 상환액·잔여 채무 입력 유지
      loanSettlement: sanitizeLoanSettlement(rawInputs.loanSettlement),
      // 이전 버전 데이터에는 없으므로 undefined → 모든 항목 '날짜 미확정'
      cashFlow: sanitizeCashFlowSchedule(rawInputs.cashFlow),
    },
    scenarios: {
      optimistic: { ...d.scenarios.optimistic, ...(r.scenarios?.optimistic ?? {}) },
      conservative: { ...d.scenarios.conservative, ...(r.scenarios?.conservative ?? {}) },
    },
    checklist: r.checklist ?? {},
    integrations: {
      disposalItems: Array.isArray(r.integrations?.disposalItems) ? r.integrations.disposalItems : [],
      subsidies: Array.isArray(r.integrations?.subsidies) ? r.integrations.subsidies : [],
    },
    displayUnit: r.displayUnit === 'manwon' ? 'manwon' : 'won',
    isDemo: !!r.isDemo,
    updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : d.updatedAt,
  }
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function createLocalStorageRepository(
  storage?: StorageLike,
  key: string = STORAGE_KEY,
): FinanceRepository {
  // SSR 안전: window.localStorage는 생성 시점이 아니라 load/save/clear 호출 시점(브라우저)에만 참조한다.
  const getStorage = (): StorageLike => storage ?? window.localStorage
  return {
    async load() {
      try {
        const raw = getStorage().getItem(key)
        return raw ? sanitizeState(JSON.parse(raw)) : null
      } catch {
        return null
      }
    },
    async save(state) {
      getStorage().setItem(key, JSON.stringify({ ...state, updatedAt: new Date().toISOString() }))
    },
    async clear() {
      getStorage().removeItem(key)
    },
  }
}
