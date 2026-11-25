'use client'

import { Activity, AlertTriangle, ArrowRight, ChevronDown, Info } from 'lucide-react'
import { useId, useState } from 'react'
import { CashFlowChart } from './CashFlowChart'
import type { FinanceController } from './hooks/useFinance'
import { useCashFlow } from './hooks/useCashFlow'
import type { CashFlowEvent, CashFlowEventStatus } from '@/lib/finance/types/cashflow'
import type { DisplayUnit } from '@/lib/finance/types/finance'
import type { ScenarioKey } from '@/lib/finance/types/scenario'
import { formatDateKo, formatMoney } from '@/lib/finance/utils/format'
import { SCENARIO_LABELS } from '@/lib/finance/utils/scenarioCalculator'
import { Badge } from './ui/Badge'
import { Card } from './ui/Card'
import { SegmentedControl } from './ui/SegmentedControl'

const SCENARIO_OPTIONS: { value: ScenarioKey; label: string }[] = [
  { value: 'optimistic', label: SCENARIO_LABELS.optimistic },
  { value: 'base', label: SCENARIO_LABELS.base },
  { value: 'conservative', label: SCENARIO_LABELS.conservative },
]

const EXCLUDED_GROUPS: { status: CashFlowEventStatus; title: string; desc: string }[] = [
  { status: 'beforeAsOf', title: '기준일 이전 · 반영 여부 확인 필요', desc: '이미 현재 현금·예금에 들어갔는지 재무정보 입력의 현금 이동 일정에서 확인해 주세요.' },
  { status: 'undated', title: '날짜 미확정', desc: '날짜를 입력하지 않아 그래프에 넣지 않았습니다 (임의 날짜로 배치하지 않음).' },
  { status: 'amountUnknown', title: '금액 미확정', desc: '금액이 정해지지 않아 계산에서 제외했습니다.' },
  { status: 'completed', title: '기준일 이전 반영 완료', desc: '현재 보유 현금·예금(시작 잔액)에 이미 포함되어 다시 계산하지 않습니다.' },
]

/**
 * 폐업 자금 흐름 — 날짜별 예상 현금 잔액.
 * 대시보드의 '예상 잔여 현금'(날짜와 무관한 합계)과 별도의 분석이며, 같은 금액 원천을 사용한다.
 */
export function CashFlowCard({
  finance,
  onNavigateInput,
  defaultScenario = 'base',
}: {
  finance: FinanceController
  onNavigateInput?: () => void
  defaultScenario?: ScenarioKey
}) {
  const [scenario, setScenario] = useState<ScenarioKey>(defaultScenario)
  const [showDetail, setShowDetail] = useState(false)
  const detailId = useId()
  const { simulation: sim, netCash, asOfDate } = useCashFlow(finance, scenario)
  const unit = finance.state.displayUnit
  const closureDate = finance.state.profile.closureDate
  const hasTimeline = sim.days.length > 0
  const pendingCount = sim.excluded.filter((e) => e.status !== 'completed').length

  return (
    <Card
      icon={<Activity size={18} />}
      title="폐업 자금 흐름"
      subtitle="날짜별 예상 현금 잔액입니다. 입력한 금액과 날짜 가정에 기반한 예상치이며 확정된 미래 잔액이 아닙니다."
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="w-full max-w-xs">
          <SegmentedControl size="sm" ariaLabel="현금흐름 시나리오" value={scenario} options={SCENARIO_OPTIONS} onChange={setScenario} />
        </div>
        <p className="text-[11px] text-ink-muted">
          기준일 {formatDateKo(asOfDate)} · 대출 원금·이자는 시나리오와 무관하게 입력값 유지
        </p>
      </div>

      {sim.maxShortage > 0 && sim.firstShortageDate && (
        <p role="alert" className="mb-4 flex gap-2 rounded-xl bg-loss-50 p-3.5 text-[13px] leading-relaxed text-loss-700">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <span>
            <strong>{formatDateKo(sim.firstShortageDate)}</strong>에 약 <strong>{formatMoney(shortageOn(sim, sim.firstShortageDate), unit)}</strong>의
            일시적 자금 부족이 예상됩니다{sim.maxShortage > shortageOn(sim, sim.firstShortageDate) && ` (최대 ${formatMoney(sim.maxShortage, unit)})`}.
            임대보증금 반환 예정일과 대출 상환일을 확인하고 자금 마련 계획을 검토해 보세요.
            {sim.endBalance >= 0 && ' 최종 잔액이 0원 이상이어도 중간에 부족 구간이 생길 수 있습니다.'}
          </span>
        </p>
      )}
      {sim.days.some((d) => d.intradayShortagePossible) && (
        <p className="mb-4 flex gap-2 rounded-xl bg-caution-50 p-3 text-xs leading-relaxed text-caution-700">
          <Info size={14} className="mt-0.5 shrink-0" />
          <span>
            {sim.days
              .filter((d) => d.intradayShortagePossible)
              .map((d) => formatDateKo(d.date))
              .join(', ')}
            에는 입금과 출금이 함께 있어 하루 합계는 0원 이상이지만, 실제 순서에 따라 일시적으로 부족할 수 있습니다 (순서를 알 수 없어 부족으로 확정하지 않음).
          </span>
        </p>
      )}

      {hasTimeline ? (
        <>
          <CashFlowChart simulation={sim} closureDate={closureDate} unit={unit} />
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ink-muted">
            <li className="flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-brand-600" /> 예상 현금 잔액
            </li>
            <li className="flex items-center gap-1.5">
              <span className="h-2.5 w-4 rounded-sm bg-loss-100" /> 자금 부족 구간
            </li>
            <li className="text-gain-600">┆ 보증금 반환</li>
            <li className="text-loss-600">┆ 대출 상환</li>
            <li className="text-brand-600">┆ 폐업 예정일{closureDate && closureDate < asOfDate ? ' (기준일 이전)' : ''}</li>
          </ul>
        </>
      ) : (
        <div className="rounded-xl bg-surface p-6 text-center text-[13px] text-ink-muted">
          날짜가 입력된 현금 이동이 없습니다. 재무정보 입력의 &lsquo;현금 이동 일정&rsquo;에서 보증금 반환일·대출 상환일 등을 입력하면 그래프가 표시됩니다.
          {onNavigateInput && (
            <button type="button" onClick={onNavigateInput} className="mx-auto mt-3 flex items-center gap-1 font-medium text-brand-600 hover:underline">
              날짜 입력하기 <ArrowRight size={14} />
            </button>
          )}
        </div>
      )}

      <dl className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="시작 현금 잔액" value={formatMoney(sim.startBalance, unit)} sub={sim.startBalanceKnown ? formatDateKo(asOfDate) : '현재 현금 미입력 · 0원으로 계산'} />
        <Stat
          label="종료 시점 예상 잔액"
          value={formatMoney(sim.endBalance, unit)}
          sub={formatDateKo(sim.endDate)}
          tone={sim.endBalance < 0 ? 'loss' : 'ink'}
        />
        <Stat label="최저 예상 잔액" value={formatMoney(sim.minBalance, unit)} sub={formatDateKo(sim.minDate)} tone={sim.minBalance < 0 ? 'loss' : 'ink'} />
        <Stat label="최초 자금 부족일" value={sim.firstShortageDate ? formatDateKo(sim.firstShortageDate) : '없음'} tone={sim.firstShortageDate ? 'loss' : 'ink'} small />
        <Stat label="최대 예상 자금 부족액" value={formatMoney(sim.maxShortage, unit)} tone={sim.maxShortage > 0 ? 'loss' : 'ink'} />
      </dl>

      {(sim.isEstimateOnly || sim.endBalance !== netCash) && (
        <p className="mt-4 flex gap-2 text-xs leading-relaxed text-ink-muted">
          <Info size={13} className="mt-0.5 shrink-0" />
          <span>
            {pendingCount > 0 && `그래프에 반영되지 않은 항목 ${pendingCount}건이 있어 실제 잔액은 달라질 수 있습니다. `}
            {sim.endBalance !== netCash &&
              `대시보드의 예상 잔여 현금(${formatMoney(netCash, unit)})은 날짜와 관계없는 합계로, 날짜 미확정·기준일 이전 항목 때문에 위 종료 잔액과 다를 수 있습니다.`}
          </span>
        </p>
      )}

      <button
        type="button"
        onClick={() => setShowDetail((v) => !v)}
        aria-expanded={showDetail}
        aria-controls={detailId}
        className="mt-4 flex w-full items-center justify-between rounded-xl bg-surface px-3.5 py-2.5 text-[13px] font-medium text-ink-soft hover:text-ink"
      >
        <span>
          날짜별 거래 내역 {sim.days.length}일{pendingCount > 0 && ` · 미반영 ${pendingCount}건`}
        </span>
        <ChevronDown size={16} className={`transition-transform ${showDetail ? 'rotate-180' : ''}`} />
      </button>
      {showDetail && (
        <div id={detailId} className="mt-3 space-y-4">
          {sim.days.length > 0 && (
            <ol className="divide-y divide-line rounded-xl border border-line">
              {sim.days.map((d) => (
                <li key={d.date} className="px-3.5 py-3 text-[13px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-ink">{formatDateKo(d.date)}</span>
                    <span className={`tabular text-xs font-semibold ${d.closingBalance < 0 ? 'text-loss-600' : 'text-ink'}`}>
                      일말 잔액 {formatMoney(d.closingBalance, unit)}
                    </span>
                  </div>
                  <ul className="mt-1.5 space-y-1">
                    {d.events.map((e) => (
                      <EventRow key={e.id} event={e} unit={unit} />
                    ))}
                  </ul>
                  {d.events.length > 1 && (
                    <p className="tabular mt-1.5 text-[11px] text-ink-muted">
                      일별 합계 유입 {formatMoney(d.inflow, unit)} · 유출 {formatMoney(d.outflow, unit)} · 순변동 {d.net >= 0 ? '+' : '−'}
                      {formatMoney(Math.abs(d.net), unit)}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )}
          {EXCLUDED_GROUPS.map((g) => {
            const items = sim.excluded.filter((e) => e.status === g.status)
            if (items.length === 0) return null
            return (
              <div key={g.status}>
                <p className="text-xs font-semibold text-ink-soft">
                  {g.title} {items.length}건
                </p>
                <p className="mb-1.5 text-[11px] text-ink-muted">{g.desc}</p>
                <ul className="space-y-1 rounded-xl bg-surface px-3.5 py-2.5 text-[13px]">
                  {items.map((e) => (
                    <EventRow key={e.id} event={e} unit={unit} showDate />
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}

function shortageOn(sim: ReturnType<typeof useCashFlow>['simulation'], date: string): number {
  const day = sim.days.find((d) => d.date === date)
  const balance = day ? day.closingBalance : sim.startBalance
  return balance < 0 ? -balance : 0
}

function Stat({ label, value, sub, tone = 'ink', small }: { label: string; value: string; sub?: string; tone?: 'ink' | 'loss'; small?: boolean }) {
  return (
    <div className="rounded-xl bg-surface px-3.5 py-3">
      <dt className="text-[11px] text-ink-muted">{label}</dt>
      <dd className={`tabular mt-1 font-semibold ${small ? 'text-sm' : 'text-[15px]'} ${tone === 'loss' ? 'text-loss-600' : 'text-ink'}`}>{value}</dd>
      {sub && <dd className="mt-0.5 text-[11px] text-ink-muted">{sub}</dd>}
    </div>
  )
}

function EventRow({ event: e, unit, showDate }: { event: CashFlowEvent; unit: DisplayUnit; showDate?: boolean }) {
  return (
    <li className="flex items-start justify-between gap-3">
      <span className="min-w-0 text-ink-soft">
        <span className="flex flex-wrap items-center gap-1.5">
          {e.label}
          {e.kind === 'deposit' && <Badge tone="gain">보증금</Badge>}
          {e.kind === 'loan' && <Badge tone="loss">대출</Badge>}
          {showDate && e.date && <span className="text-[11px] text-ink-muted">{formatDateKo(e.date)}</span>}
        </span>
        {e.note && <span className="block text-[11px] text-ink-muted">{e.note}</span>}
      </span>
      <span className={`tabular shrink-0 ${e.direction === 'in' ? 'text-gain-600' : 'text-loss-600'}`}>
        {e.amount === null ? (
          <Badge tone="caution">금액 미확정</Badge>
        ) : (
          <>
            {e.direction === 'in' ? '+' : '−'}
            {formatMoney(e.amount, unit)}
          </>
        )}
      </span>
    </li>
  )
}
