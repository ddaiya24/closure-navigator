'use client'

import { useCallback, useMemo } from 'react'
import type { FinanceController } from './useFinance'
import type { CashFlowDateRef } from '@/lib/finance/types/cashflow'
import type { ScenarioKey } from '@/lib/finance/types/scenario'
import { buildCashFlowEvents, simulateCashFlow, startBalanceOf, todayInSeoul } from '@/lib/finance/utils/cashFlow'

/** 기준일 (저장값이 없으면 오늘, 한국 시간). 브라우저에서만 호출되는 화면에서 사용 */
export function useAsOfDate(finance: FinanceController): string {
  const saved = finance.state.inputs.cashFlow?.asOfDate ?? null
  return useMemo(() => saved ?? todayInSeoul(), [saved])
}

/** 선택한 시나리오 기준의 현금 이동 이벤트와 날짜별 잔액 */
export function useCashFlow(finance: FinanceController, scenario: ScenarioKey = 'base') {
  const { summary, scenarios, state, integrations } = finance
  const asOfDate = useAsOfDate(finance)
  const scenarioValues = scenario === 'base' ? undefined : scenarios.find((s) => s.key === scenario)?.values

  return useMemo(() => {
    const events = buildCashFlowEvents(summary, state.inputs, { asOfDate, scenarioValues, integrations })
    const simulation = simulateCashFlow(events, startBalanceOf(summary), asOfDate)
    const netCash = scenarios.find((s) => s.key === scenario)?.netCash ?? summary.netCash
    return { asOfDate, events, simulation, netCash }
  }, [summary, scenarios, state.inputs, asOfDate, scenarioValues, integrations, scenario])
}

/** 날짜는 원천 데이터(일정 / 대출 카드)에 저장한다 — 같은 날짜를 두 곳에 따로 저장하지 않음 */
export function useCashFlowActions(finance: FinanceController) {
  const { actions } = finance

  const setDate = useCallback(
    (ref: CashFlowDateRef, date: string | null) => {
      if (ref.type === 'schedule') {
        actions.setCashFlow((cur) => {
          const dates = { ...cur.dates }
          if (date) dates[ref.key] = date
          else delete dates[ref.key]
          return { ...cur, dates }
        })
        return
      }
      const field = ref.type === 'loanRepay' ? 'repayDate' : 'costDate'
      actions.setLoanSettlement((cur) => ({
        ...cur,
        loans: cur.loans.map((l) => (l.id === ref.loanId ? { ...l, [field]: date } : l)),
      }))
    },
    [actions],
  )

  const setCompleted = useCallback(
    (eventId: string, done: boolean) =>
      actions.setCashFlow((cur) => {
        const completed = { ...cur.completed }
        if (done) completed[eventId] = true
        else delete completed[eventId]
        return { ...cur, completed }
      }),
    [actions],
  )

  const setAsOfDate = useCallback((date: string | null) => actions.setCashFlow((cur) => ({ ...cur, asOfDate: date })), [actions])

  return { setDate, setCompleted, setAsOfDate }
}
