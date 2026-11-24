'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createEmptyState } from '@/lib/finance/data/defaults'
import { createDemoState } from '@/lib/finance/data/demoData'
import { createLocalStorageRepository, type FinanceRepository, type FinanceState } from '@/lib/finance/services/financeStorage'
import type { DepositSettlement } from '@/lib/finance/types/deposit'
import type { LoanSettlement } from '@/lib/finance/types/loan'
import type { CashFlowSchedule } from '@/lib/finance/types/cashflow'
import type { AssetKey, BusinessProfile, DisplayUnit, ExpenseKey, FinanceInputs, MoneyInput } from '@/lib/finance/types/finance'
import type { CalendarEvent, DisposalItem, IntegrationData, SubsidyRecord } from '@/lib/finance/types/integrations'
import type { AdjustableScenarioKey, ScenarioAdjustment, ScenarioVariable } from '@/lib/finance/types/scenario'
import type { TaxFilingId } from '@/lib/finance/types/tax'
import { createEmptyDepositSettlement } from '@/lib/finance/utils/depositSettlement'
import { createEmptyLoanSettlement } from '@/lib/finance/utils/loanSettlement'
import { createEmptyCashFlowSchedule } from '@/lib/finance/utils/cashFlow'
import { calculateFinance } from '@/lib/finance/utils/financeCalculator'
import { calculateScenarios, createDefaultScenarioSettings } from '@/lib/finance/utils/scenarioCalculator'
import { buildTaxFilings, sortByDeadline, toCalendarEvents } from '@/lib/finance/utils/taxDeadlineCalculator'

export interface UseFinanceOptions {
  repository?: FinanceRepository
  /** 통합 시 사진 모듈이 넘겨주는 물품 목록 (있으면 저장된 샘플보다 우선) */
  disposalItems?: DisposalItem[]
  /** 통합 시 지원제도 모듈이 넘겨주는 지원금 목록 */
  subsidies?: SubsidyRecord[]
  /** 세금 일정이 바뀔 때마다 캘린더 모듈로 전달 */
  onCalendarEventsChange?: (events: CalendarEvent[]) => void
  /** 검증된 공휴일 목록 (음력·대체공휴일 등) */
  extraHolidays?: readonly string[]
}

type Status = 'loading' | 'empty' | 'ready'

export function useFinance(options: UseFinanceOptions = {}) {
  const { disposalItems, subsidies, onCalendarEventsChange, extraHolidays } = options
  const repoRef = useRef<FinanceRepository>(options.repository ?? createLocalStorageRepository())
  const [state, setState] = useState<FinanceState>(createEmptyState)
  const [status, setStatus] = useState<Status>('loading')

  // 최초 로드
  useEffect(() => {
    let alive = true
    repoRef.current.load().then((saved) => {
      if (!alive) return
      if (saved) {
        setState(saved)
        setStatus('ready')
      } else {
        setStatus('empty')
      }
    })
    return () => {
      alive = false
    }
  }, [])

  // 변경 시 자동 저장
  useEffect(() => {
    if (status !== 'ready') return
    const t = setTimeout(() => void repoRef.current.save(state), 250)
    return () => clearTimeout(t)
  }, [state, status])

  const update = useCallback((fn: (s: FinanceState) => FinanceState) => setState((s) => fn(s)), [])

  const start = useCallback((mode: 'blank' | 'demo') => {
    setState(mode === 'demo' ? createDemoState() : createEmptyState())
    setStatus('ready')
  }, [])

  const reset = useCallback(async () => {
    await repoRef.current.clear()
    setState(createEmptyState())
    setStatus('empty')
  }, [])

  const setProfile = useCallback(
    (patch: Partial<BusinessProfile>) => update((s) => ({ ...s, profile: { ...s.profile, ...patch } })),
    [update],
  )

  const setAsset = useCallback(
    (key: AssetKey, value: MoneyInput) =>
      update((s) => ({ ...s, inputs: { ...s.inputs, assets: { ...s.inputs.assets, [key]: value } } })),
    [update],
  )

  const setExpense = useCallback(
    (key: ExpenseKey, value: MoneyInput) =>
      update((s) => ({ ...s, inputs: { ...s.inputs, expenses: { ...s.inputs.expenses, [key]: value } } })),
    [update],
  )

  const setRemainingLoan = useCallback(
    (value: MoneyInput) => update((s) => ({ ...s, inputs: { ...s.inputs, remainingLoan: value } })),
    [update],
  )

  const setEquipmentSource = useCallback(
    (source: FinanceInputs['equipmentSource']) =>
      update((s) => ({ ...s, inputs: { ...s.inputs, equipmentSource: source } })),
    [update],
  )

  /** 보증금 정산 상세 입력 변경 (기존 assets.depositReturn 값은 건드리지 않음) */
  const setDepositSettlement = useCallback(
    (fn: (current: DepositSettlement) => DepositSettlement) =>
      update((s) => ({
        ...s,
        inputs: { ...s.inputs, depositSettlement: fn(s.inputs.depositSettlement ?? createEmptyDepositSettlement()) },
      })),
    [update],
  )

  /** 대출 정산 상세 입력 변경 (기존 loanRepayment·remainingLoan 값은 건드리지 않음) */
  const setLoanSettlement = useCallback(
    (fn: (current: LoanSettlement) => LoanSettlement) =>
      update((s) => ({
        ...s,
        inputs: { ...s.inputs, loanSettlement: fn(s.inputs.loanSettlement ?? createEmptyLoanSettlement()) },
      })),
    [update],
  )

  /** 현금 이동 예정일·기준일 변경 (금액·정산 방식과 별도로 저장) */
  const setCashFlow = useCallback(
    (fn: (current: CashFlowSchedule) => CashFlowSchedule) =>
      update((s) => ({ ...s, inputs: { ...s.inputs, cashFlow: fn(s.inputs.cashFlow ?? createEmptyCashFlowSchedule()) } })),
    [update],
  )

  const setScenarioAdjustment = useCallback(
    (scenario: AdjustableScenarioKey, variable: ScenarioVariable, adj: ScenarioAdjustment) =>
      update((s) => ({
        ...s,
        scenarios: { ...s.scenarios, [scenario]: { ...s.scenarios[scenario], [variable]: adj } },
      })),
    [update],
  )

  const resetScenarios = useCallback(
    () => update((s) => ({ ...s, scenarios: createDefaultScenarioSettings() })),
    [update],
  )

  const toggleChecklist = useCallback(
    (id: TaxFilingId) => update((s) => ({ ...s, checklist: { ...s.checklist, [id]: !s.checklist[id] } })),
    [update],
  )

  const setDisplayUnit = useCallback((unit: DisplayUnit) => update((s) => ({ ...s, displayUnit: unit })), [update])

  const setIntegrations = useCallback(
    (data: Partial<IntegrationData>) =>
      update((s) => ({ ...s, integrations: { ...s.integrations, ...data } })),
    [update],
  )

  // 외부에서 주입된 연동 데이터가 있으면 우선 사용
  const integrations: IntegrationData = useMemo(
    () => ({
      disposalItems: disposalItems ?? state.integrations.disposalItems,
      subsidies: subsidies ?? state.integrations.subsidies,
    }),
    [disposalItems, subsidies, state.integrations],
  )

  const summary = useMemo(
    () => calculateFinance(state.profile, state.inputs, integrations),
    [state.profile, state.inputs, integrations],
  )

  const scenarios = useMemo(() => calculateScenarios(summary, state.scenarios), [summary, state.scenarios])

  const taxFilings = useMemo(
    () => sortByDeadline(buildTaxFilings(state.profile, { extraHolidays })),
    [state.profile, extraHolidays],
  )

  const calendarEvents = useMemo(() => toCalendarEvents(taxFilings, state.checklist), [taxFilings, state.checklist])

  useEffect(() => {
    onCalendarEventsChange?.(calendarEvents)
  }, [calendarEvents, onCalendarEventsChange])

  return {
    status,
    state,
    integrations,
    externalIntegrations: { disposal: disposalItems !== undefined, subsidies: subsidies !== undefined },
    summary,
    scenarios,
    taxFilings,
    calendarEvents,
    actions: {
      start,
      reset,
      setProfile,
      setAsset,
      setExpense,
      setRemainingLoan,
      setEquipmentSource,
      setDepositSettlement,
      setLoanSettlement,
      setCashFlow,
      setScenarioAdjustment,
      resetScenarios,
      toggleChecklist,
      setDisplayUnit,
      setIntegrations,
    },
  }
}

export type FinanceController = ReturnType<typeof useFinance>
