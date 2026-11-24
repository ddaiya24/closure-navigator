import type {
  CashFlowDateRef,
  CashFlowDay,
  CashFlowDirection,
  CashFlowEvent,
  CashFlowEventKind,
  CashFlowPoint,
  CashFlowSchedule,
  CashFlowSimulation,
  ShortageRange,
} from '../types/cashflow'
import type { FinanceInputs, FinanceSummary, LineItem } from '../types/finance'
import type { IntegrationData } from '../types/integrations'
import { summarizeSubsidies } from './integrationCalculator'

// ───────────────────────── 날짜 (Asia/Seoul, YYYY-MM-DD) ─────────────────────────

const seoulFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** 한국 시간 기준 오늘 날짜 (UTC 변환으로 하루 밀리지 않도록 타임존을 명시) */
export function todayInSeoul(now: Date = new Date()): string {
  return seoulFormatter.format(now)
}

/** 실제 존재하는 YYYY-MM-DD 날짜인지 (2026-02-30 같은 값 거부) */
export function isValidDateString(v: unknown): v is string {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const [y, m, d] = v.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1, d))
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d
}

/** 그래프 축 배치용 타임스탬프 (UTC 자정 — 표시용 날짜는 항상 문자열에서 직접 만든다) */
export function dateToAxisValue(date: string): number {
  const [y, m, d] = date.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

export function axisValueToDate(value: number): string {
  return new Date(value).toISOString().slice(0, 10)
}

// ───────────────────────── 저장 데이터 ─────────────────────────

export function createEmptyCashFlowSchedule(): CashFlowSchedule {
  return { asOfDate: null, dates: {}, completed: {} }
}

const KEY_PATTERN = /^[A-Za-z0-9:_-]{1,100}$/
const MAX_ENTRIES = 200

/**
 * 저장된 현금흐름 일정 보정. 이전 버전 데이터에는 없으므로 undefined (날짜 미확정 상태로 동작).
 * 잘못된 날짜·키는 버린다 (임의 날짜로 바꾸지 않음).
 */
export function sanitizeCashFlowSchedule(raw: unknown): CashFlowSchedule | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const r = raw as Record<string, unknown>
  const dates: CashFlowSchedule['dates'] = {}
  const completed: CashFlowSchedule['completed'] = {}
  if (r.dates && typeof r.dates === 'object') {
    for (const [k, v] of Object.entries(r.dates as Record<string, unknown>).slice(0, MAX_ENTRIES)) {
      if (KEY_PATTERN.test(k) && isValidDateString(v)) dates[k] = v
    }
  }
  if (r.completed && typeof r.completed === 'object') {
    for (const [k, v] of Object.entries(r.completed as Record<string, unknown>).slice(0, MAX_ENTRIES)) {
      if (KEY_PATTERN.test(k) && v === true) completed[k] = true
    }
  }
  return { asOfDate: isValidDateString(r.asOfDate) ? r.asOfDate : null, dates, completed }
}

// ───────────────────────── 이벤트 생성 ─────────────────────────

export interface BuildCashFlowOptions {
  asOfDate: string
  /** 시나리오별 금액 (기존 시나리오 변수 5개만). 대출 원금·이자·잔여 채무는 조정하지 않는다 */
  scenarioValues?: Partial<Record<string, number>>
  integrations?: IntegrationData
}

/** 보유 현금(시작 잔액)은 이벤트가 아니다 */
const START_BALANCE_KEY = 'cash'
const LOAN_LINE_KEYS = new Set(['loanRepayment', 'loanInterestFees'])

/**
 * 재무 계산 결과(중복이 제거된 단일 원천)에서 현금 이동 이벤트를 만든다 (순수 함수).
 *
 * - 보증금은 공제 후 예상 반환액 하나의 유입 이벤트 → 보증금에서 공제한 비용은 별도 유출을 만들지 않는다.
 * - 보증금 공제와 겹치는 지출은 이미 공제분을 뺀 '현금 지급분'만 유출로 만든다.
 * - 대출 상세 계산을 쓰면 대출별로 원금 상환·이자/수수료 이벤트를 각각 만든다 (기존 수동 입력값은 쓰지 않음).
 * - 미입력(빈칸) 항목은 만들지 않고, 미확정 금액·날짜 미입력·기준일 이전 항목은 그래프에서 제외되도록 상태를 표시한다.
 */
export function buildCashFlowEvents(
  summary: FinanceSummary,
  inputs: FinanceInputs,
  options: BuildCashFlowOptions,
): CashFlowEvent[] {
  const schedule = inputs.cashFlow ?? createEmptyCashFlowSchedule()
  const { asOfDate, scenarioValues = {} } = options
  const events: CashFlowEvent[] = []

  const push = (e: {
    id: string
    sourceId: string
    label: string
    kind: CashFlowEventKind
    direction: CashFlowDirection
    amount: number | null
    date: string | null
    dateRef: CashFlowDateRef
    note?: string
    forceUnconfirmed?: boolean
  }) => {
    if (e.amount === 0) return // 이동할 현금 없음
    const date = isValidDateString(e.date) ? e.date : null
    let status: CashFlowEvent['status']
    if (e.amount === null || e.forceUnconfirmed) status = 'amountUnknown'
    else if (date === null) status = 'undated'
    else if (date < asOfDate) status = schedule.completed[e.id] ? 'completed' : 'beforeAsOf'
    else status = 'scheduled'
    events.push({
      id: e.id,
      sourceId: e.sourceId,
      label: e.label,
      kind: e.kind,
      direction: e.direction,
      amount: e.amount,
      date,
      confirmed: e.amount !== null && !e.forceUnconfirmed && date !== null,
      status,
      dateRef: e.dateRef,
      note: e.note,
    })
  }

  const fromLine = (item: LineItem, direction: CashFlowDirection) => {
    if (item.key === START_BALANCE_KEY || item.status === 'notApplicable' || item.status === 'empty') return
    const amount = item.amount === null ? null : (scenarioValues[item.key] ?? item.amount)
    const kind: CashFlowEventKind =
      item.key === 'depositReturn' ? 'deposit' : item.source === 'subsidy' ? 'subsidy' : direction === 'in' ? 'asset' : 'expense'
    let note: string | undefined
    if (item.adjustment?.kind === 'depositNet') note = '보증금에서 공제한 비용을 뺀 예상 반환액'
    if (item.adjustment?.kind === 'depositOverlap' && item.adjustment.excludedAmount > 0)
      note = '보증금에서 공제되는 금액은 반환액에 반영되어 현금 지급분만 표시'
    if (scenarioValues[item.key] !== undefined && item.amount !== null && scenarioValues[item.key] !== item.amount)
      note = `${note ? `${note} · ` : ''}시나리오 가정 적용`
    push({
      id: item.key,
      sourceId: item.key,
      label: item.label,
      kind,
      direction,
      amount,
      date: schedule.dates[item.key] ?? null,
      dateRef: { type: 'schedule', key: item.key },
      note,
    })
  }

  summary.assetItems.forEach((i) => fromLine(i, 'in'))

  // 지급 확정 전 지원금은 계산에 넣지 않고 별도로 표시만 한다
  if (options.integrations && options.integrations.subsidies.length > 0) {
    const potential = summarizeSubsidies(options.integrations.subsidies).potential
    if (potential > 0) {
      push({
        id: 'subsidyPotential',
        sourceId: 'subsidyPotential',
        label: '지원금 (신청 가능·심사 중)',
        kind: 'subsidy',
        direction: 'in',
        amount: potential,
        date: schedule.dates.subsidyPotential ?? null,
        dateRef: { type: 'schedule', key: 'subsidyPotential' },
        note: '지급이 확정되지 않아 계산에서 제외',
        forceUnconfirmed: true,
      })
    }
  }

  summary.expenseItems.forEach((i) => {
    if (summary.loanSettlement && LOAN_LINE_KEYS.has(i.key)) return // 대출별 이벤트로 대체
    fromLine(i, 'out')
  })

  if (summary.loanSettlement) {
    const entries = inputs.loanSettlement?.loans ?? []
    summary.loanSettlement.loans.forEach((loan) => {
      const entry = entries.find((l) => l.id === loan.id)
      const repayIssue = loan.issues.includes('repayExceedsBalance') || loan.issues.includes('repayUnknown')
      if (!loan.issues.includes('repayEmpty')) {
        push({
          id: `loan:${loan.id}:principal`,
          sourceId: `loan:${loan.id}`,
          label: `${loan.label} 원금 상환`,
          kind: 'loan',
          direction: 'out',
          amount: repayIssue ? null : loan.repayPrincipal,
          date: entry?.repayDate ?? null,
          dateRef: { type: 'loanRepay', loanId: loan.id },
          note: loan.issues.includes('repayExceedsBalance') ? '상환 예정 원금 입력 오류' : undefined,
        })
      }
      const costUnknown = loan.issues.includes('costUnknown')
      push({
        id: `loan:${loan.id}:cost`,
        sourceId: `loan:${loan.id}`,
        label: `${loan.label} 이자·수수료`,
        kind: 'loan',
        direction: 'out',
        amount: costUnknown && loan.interestAndFees === 0 ? null : loan.interestAndFees,
        date: entry?.costDate ?? null,
        dateRef: { type: 'loanCost', loanId: loan.id },
        note: costUnknown ? '미확정 이자·수수료는 제외' : undefined,
      })
    })
  }

  return events
}

// ───────────────────────── 일별 잔액 시뮬레이션 ─────────────────────────

/**
 * 날짜별 예상 현금 잔액 (순수 함수).
 *
 * 특정 시점의 예상 현금 잔액 = 시작 현금 잔액 + 그 시점까지 누적 유입 − 그 시점까지 누적 유출
 *
 * - 'scheduled' 이벤트만 반영한다. 날짜·금액 미확정, 기준일 이전 항목은 제외 목록으로 돌려준다.
 * - 같은 날의 거래는 일별로 합산한다. 일중 순서를 알 수 없으므로 일말 잔액이 0 이상이면 부족으로 확정하지 않고
 *   intradayShortagePossible로만 표시한다.
 */
export function simulateCashFlow(
  events: readonly CashFlowEvent[],
  startBalance: number | null,
  asOfDate: string,
): CashFlowSimulation {
  const start = startBalance ?? 0
  const scheduled = events.filter((e) => e.status === 'scheduled')
  const excluded = events.filter((e) => e.status !== 'scheduled')

  const byDate = new Map<string, CashFlowEvent[]>()
  for (const e of scheduled) byDate.set(e.date!, [...(byDate.get(e.date!) ?? []), e])
  const dates = [...byDate.keys()].sort()

  let balance = start
  const days: CashFlowDay[] = dates.map((date) => {
    const dayEvents = [...byDate.get(date)!].sort((a, b) => a.id.localeCompare(b.id))
    const inflow = dayEvents.filter((e) => e.direction === 'in').reduce((a, e) => a + e.amount!, 0)
    const outflow = dayEvents.filter((e) => e.direction === 'out').reduce((a, e) => a + e.amount!, 0)
    const openingBalance = balance
    balance = openingBalance + inflow - outflow
    return {
      date,
      events: dayEvents,
      inflow,
      outflow,
      net: inflow - outflow,
      openingBalance,
      closingBalance: balance,
      intradayShortagePossible: inflow > 0 && outflow > 0 && balance >= 0 && openingBalance - outflow < 0,
    }
  })

  const points: CashFlowPoint[] = [
    { date: asOfDate, balance: start, isStart: true },
    ...days.map((d) => ({ date: d.date, balance: d.closingBalance, isStart: false })),
  ]

  let minBalance = start
  let minDate = asOfDate
  for (const d of days) {
    if (d.closingBalance < minBalance) {
      minBalance = d.closingBalance
      minDate = d.date
    }
  }

  const shortageRanges: ShortageRange[] = []
  let open: ShortageRange | null = start < 0 ? { start: asOfDate, end: null } : null
  for (const d of days) {
    if (d.closingBalance < 0 && !open) open = { start: d.date, end: null }
    else if (d.closingBalance >= 0 && open) {
      shortageRanges.push({ ...open, end: d.date })
      open = null
    }
  }
  if (open) shortageRanges.push(open)

  const last = days.at(-1)
  return {
    asOfDate,
    startBalance: start,
    startBalanceKnown: startBalance !== null,
    days,
    points,
    endDate: last?.date ?? asOfDate,
    endBalance: last?.closingBalance ?? start,
    minBalance,
    minDate,
    firstShortageDate: shortageRanges[0]?.start ?? null,
    maxShortage: minBalance < 0 ? -minBalance : 0,
    shortageRanges,
    excluded,
    isEstimateOnly:
      startBalance === null || excluded.some((e) => e.status === 'undated' || e.status === 'amountUnknown' || e.status === 'beforeAsOf'),
  }
}

/** 화면에서 쓰는 시작 잔액: '현재 보유 현금·예금' (미입력·미확정이면 null) */
export function startBalanceOf(summary: FinanceSummary): number | null {
  const cash = summary.assetItems.find((i) => i.key === START_BALANCE_KEY)
  return cash && cash.amount !== null ? cash.amount : null
}
