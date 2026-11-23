'use client'

import { CalendarRange, Info } from 'lucide-react'
import type { FinanceController } from './hooks/useFinance'
import { useCashFlow, useCashFlowActions } from './hooks/useCashFlow'
import type { CashFlowEvent } from '@/lib/finance/types/cashflow'
import type { DisplayUnit } from '@/lib/finance/types/finance'
import { todayInSeoul } from '@/lib/finance/utils/cashFlow'
import { formatMoney } from '@/lib/finance/utils/format'
import { Badge } from './ui/Badge'
import { Card } from './ui/Card'

const dateInputClass =
  'h-10 w-full rounded-xl border border-line bg-card px-3 text-sm text-ink outline-none focus:border-brand-500 sm:w-44'

const METHOD_LABEL = {
  sameCost: { text: '보증금에서 공제', tone: 'brand' as const },
  separateCash: { text: '현금으로 직접 지급', tone: 'neutral' as const },
  pending: { text: '정산 방식 미확정', tone: 'caution' as const },
}

/**
 * 현금 이동 일정 입력.
 * 금액은 위 입력(보증금 공제·대출 정산 반영 후)을 그대로 쓰고, 여기서는 날짜와 기준일 이전 반영 여부만 저장한다.
 */
export function CashFlowScheduleCard({ finance }: { finance: FinanceController }) {
  const { events, asOfDate } = useCashFlow(finance)
  const { setDate, setCompleted, setAsOfDate } = useCashFlowActions(finance)
  const { summary, state } = finance
  const unit = state.displayUnit
  const savedAsOf = state.inputs.cashFlow?.asOfDate ?? null
  const inflows = events.filter((e) => e.direction === 'in')
  const outflows = events.filter((e) => e.direction === 'out')
  const deposit = summary.depositSettlement

  return (
    <Card
      icon={<CalendarRange size={18} />}
      title="현금 이동 일정"
      subtitle="각 금액이 실제로 들어오거나 나가는 날짜를 입력하세요. 날짜를 비워 두면 '날짜 미확정'으로 남고 날짜별 현금흐름 그래프에서 제외됩니다."
    >
      <div className="mb-5 flex flex-col gap-2 rounded-xl bg-surface p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[13px] font-medium text-ink">분석 기준일</p>
          <p className="text-xs text-ink-muted">
            이 날짜의 &lsquo;현재 보유 현금·예금&rsquo;을 시작 잔액으로 씁니다. 비우면 오늘({todayInSeoul()}, 한국 시간)입니다.
          </p>
        </div>
        <input
          type="date"
          aria-label="분석 기준일"
          value={savedAsOf ?? ''}
          min="2000-01-01"
          max="2100-12-31"
          onChange={(e) => setAsOfDate(e.target.value || null)}
          className={dateInputClass}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <EventGroup
          title="현금 유입"
          tone="gain"
          events={inflows}
          unit={unit}
          asOfDate={asOfDate}
          onDate={setDate}
          onCompleted={setCompleted}
          empty="금액이 입력된 회수 자금이 없습니다."
        />
        <EventGroup
          title="현금 유출"
          tone="loss"
          events={outflows}
          unit={unit}
          asOfDate={asOfDate}
          onDate={setDate}
          onCompleted={setCompleted}
          empty="금액이 입력된 폐업 지출이 없습니다."
        />
      </div>

      {deposit && (deposit.result.deductions.some((d) => (d.amount ?? 0) > 0) || deposit.overlaps.length > 0) && (
        <div className="mt-6">
          <p className="text-[13px] font-semibold text-ink">보증금 정산 방식</p>
          <p className="mb-2 text-xs text-ink-muted">
            보증금에서 공제하는 비용은 반환액을 줄이는 방식으로 이미 반영되어 별도 지급일이 없습니다. 같은 비용이 두 번 빠지지 않도록 비용마다 한 가지 방식에만 반영됩니다.
          </p>
          <ul className="divide-y divide-line rounded-xl border border-line text-[13px]">
            {deposit.result.deductions
              .filter((d) => (d.amount ?? 0) > 0)
              .map((d) => (
                <li key={d.key} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
                  <span className="text-ink-soft">{d.label}</span>
                  <span className="flex items-center gap-2">
                    <Badge tone="brand">보증금에서 공제</Badge>
                    <span className="tabular text-ink">{formatMoney(d.amount!, unit)}</span>
                  </span>
                </li>
              ))}
            {deposit.overlaps.map((o) => {
              const m = o.decision ? METHOD_LABEL[o.decision] : METHOD_LABEL.pending
              const cash = o.expenseAmount - o.excludedFromExpense
              return (
                <li key={o.id} className="px-3.5 py-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-ink-soft">폐업 지출 &lsquo;{o.expenseLabel}&rsquo;</span>
                    <Badge tone={m.tone}>{m.text}</Badge>
                  </div>
                  <p className="tabular mt-1 text-xs text-ink-muted">
                    입력 {formatMoney(o.expenseAmount, unit)} → 보증금 공제로 처리 {formatMoney(o.excludedFromExpense, unit)} · 현금 직접 지급 {formatMoney(cash, unit)}
                    {o.decision === null && ' (확인 전에는 중복 차감 방지를 위해 보증금 공제로 계산 — 보증금 정산에서 선택)'}
                  </p>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </Card>
  )
}

function EventGroup({
  title,
  tone,
  events,
  unit,
  asOfDate,
  onDate,
  onCompleted,
  empty,
}: {
  title: string
  tone: 'gain' | 'loss'
  events: CashFlowEvent[]
  unit: DisplayUnit
  asOfDate: string
  onDate: ReturnType<typeof useCashFlowActions>['setDate']
  onCompleted: ReturnType<typeof useCashFlowActions>['setCompleted']
  empty: string
}) {
  return (
    <section aria-label={`${title} 일정`}>
      <p className={`mb-2 text-[13px] font-semibold ${tone === 'gain' ? 'text-gain-700' : 'text-loss-700'}`}>{title}</p>
      {events.length === 0 ? (
        <p className="rounded-xl bg-surface p-3 text-xs text-ink-muted">{empty}</p>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line">
          {events.map((e) => {
            const past = e.date !== null && e.date < asOfDate
            return (
              <li key={e.id} className="space-y-2 px-3.5 py-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-1.5 text-[13px] font-medium text-ink">
                      {e.label}
                      {e.kind === 'deposit' && <Badge tone="gain">보증금</Badge>}
                      {e.kind === 'loan' && <Badge tone="loss">대출 정산</Badge>}
                    </p>
                    {e.note && <p className="text-[11px] text-ink-muted">{e.note}</p>}
                  </div>
                  {e.amount === null ? (
                    <Badge tone="caution">금액 미확정</Badge>
                  ) : (
                    <span className={`tabular shrink-0 text-[13px] font-semibold ${tone === 'gain' ? 'text-gain-600' : 'text-loss-600'}`}>
                      {formatMoney(e.amount, unit)}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="date"
                    aria-label={`${e.label} 예정일`}
                    value={e.date ?? ''}
                    min="2000-01-01"
                    max="2100-12-31"
                    onChange={(ev) => onDate(e.dateRef, ev.target.value || null)}
                    className={dateInputClass}
                  />
                  {e.date === null && <Badge>날짜 미확정</Badge>}
                </div>
                {past && (
                  <label className="flex items-start gap-2 text-xs text-ink-soft">
                    <input
                      type="checkbox"
                      checked={e.status === 'completed'}
                      onChange={(ev) => onCompleted(e.id, ev.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[var(--color-brand-600)]"
                    />
                    <span>
                      기준일 이전 거래입니다. 이미 &lsquo;현재 보유 현금·예금&rsquo;에 반영되었으면 체크하세요.
                      {e.status === 'beforeAsOf' && <span className="block text-caution-700">확인 전까지 현금흐름에서 제외됩니다.</span>}
                    </span>
                  </label>
                )}
              </li>
            )
          })}
        </ul>
      )}
      <p className="mt-2 flex gap-1.5 text-[11px] text-ink-muted">
        <Info size={12} className="mt-0.5 shrink-0" />
        금액이 0원이거나 빈칸인 항목은 현금 이동이 없어 표시하지 않습니다.
      </p>
    </section>
  )
}
