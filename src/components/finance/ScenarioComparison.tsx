'use client'

import { AlertOctagon, BarChart3, Info, RotateCcw, SlidersHorizontal, Target, Zap } from 'lucide-react'
import { useState } from 'react'
import { CashFlowCard } from './CashFlowCard'
import type { FinanceController } from './hooks/useFinance'
import type { DisplayUnit } from '@/lib/finance/types/finance'
import type { AdjustableScenarioKey, ScenarioResult, ScenarioVariable } from '@/lib/finance/types/scenario'
import { formatInputNumber, formatMoney, formatSignedMoney, parseMoneyInput } from '@/lib/finance/utils/format'
import {
  findBreakEvenConditions,
  getBaseValues,
  PRESET_RATIOS,
  rankVariableImpact,
  resolveAdjustment,
  SCENARIO_VARIABLES,
} from '@/lib/finance/utils/scenarioCalculator'
import { ScenarioFlowChart, ScenarioNetCashChart } from './FinancialCharts'
import { Badge } from './ui/Badge'
import { Card } from './ui/Card'
import { SegmentedControl } from './ui/SegmentedControl'
import { RevealGroup } from '@/components/shared/motion'

const pct = (r: number) => `${r >= 1 ? '+' : '−'}${Math.round(Math.abs(r - 1) * 100)}%`

function ResultCard({ result, unit }: { result: ScenarioResult; unit: DisplayUnit }) {
  const negative = result.netCash < 0
  const accent = result.key === 'base' ? 'border-brand-200' : 'border-line'
  return (
    <div className={`rounded-[var(--radius-card)] border bg-card p-4 sm:p-5 ${accent}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-ink">{result.label} 시나리오</p>
        {result.key === 'base' && <Badge tone="brand">입력값</Badge>}
      </div>
      <p className={`text-figure mt-2 transition-colors ${negative ? 'text-loss-600' : 'text-ink'}`}>
        {negative && <span className="mr-1 text-sm font-semibold">부족</span>}
        {formatMoney(Math.abs(result.netCash), unit)}
      </p>
      <p
        className={`tabular mt-1 text-[13px] ${
          result.diffFromBase > 0 ? 'text-gain-600' : result.diffFromBase < 0 ? 'text-loss-600' : 'text-ink-muted'
        }`}
      >
        {result.key === 'base' ? '기준' : `기본 대비 ${formatSignedMoney(result.diffFromBase, unit)}`}
      </p>
    </div>
  )
}

function AmountInput({ value, onCommit }: { value: number; onCommit: (v: number) => void }) {
  const [text, setText] = useState(formatInputNumber(value))
  const [error, setError] = useState(false)
  // 슬라이더 등 외부에서 값이 바뀌면 입력창 동기화 (렌더 중 상태 조정 패턴)
  const [syncedValue, setSyncedValue] = useState(value)
  if (syncedValue !== value) {
    setSyncedValue(value)
    setText(formatInputNumber(value))
  }
  return (
    <div className={`flex h-9 w-full items-center rounded-lg border bg-card px-2.5 sm:w-36 ${error ? 'border-loss-500' : 'border-line focus-within:border-brand-500'}`}>
      <input
        type="text"
        inputMode="numeric"
        value={text}
        aria-label="금액 직접 입력"
        onChange={(e) => {
          const r = parseMoneyInput(e.target.value)
          if (!r.ok) {
            setError(true)
            return
          }
          setError(false)
          setText(r.value === null ? '' : formatInputNumber(r.value))
          if (r.value !== null) onCommit(r.value)
        }}
        onBlur={() => {
          setError(false)
          setText(formatInputNumber(value))
        }}
        className="tabular min-w-0 flex-1 bg-transparent text-right text-sm font-medium text-ink outline-none"
      />
      <span className="ml-1 text-xs text-ink-muted">원</span>
    </div>
  )
}

function sliderMax(base: number, current: number) {
  const raw = Math.max(base * 2, current * 1.2, 1_000_000)
  return Math.ceil(raw / 100_000) * 100_000
}

export function ScenarioComparison({ finance }: { finance: FinanceController }) {
  const { summary, scenarios, state, actions } = finance
  const unit = state.displayUnit
  const [editing, setEditing] = useState<AdjustableScenarioKey>('conservative')
  const base = getBaseValues(summary)
  const impacts = rankVariableImpact(scenarios)
  const breakEven = findBreakEvenConditions(summary)
  const maxSwing = Math.max(1, ...impacts.map((i) => i.swing))
  const resultOf = (k: string) => scenarios.find((s) => s.key === k)!
  const editingResult = resultOf(editing)
  const unresolvedBases = SCENARIO_VARIABLES.filter((v) => {
    const item = [...summary.assetItems, ...summary.expenseItems].find((i) => i.key === v.key)
    return item && (item.status === 'unknown' || item.status === 'empty')
  })

  return (
    <RevealGroup className="space-y-5">
      <div className="flex gap-3 rounded-[var(--radius-card)] border border-caution-100 bg-caution-50 p-4 text-[13px] leading-relaxed text-caution-700">
        <Info size={16} className="mt-0.5 shrink-0" />
        <div>
          <p>
            <strong>기본 시나리오</strong>는 입력한 예상값이에요. 낙관·보수 시나리오의 초기값은 수익 {pct(PRESET_RATIOS.optimistic.income)}/
            {pct(PRESET_RATIOS.conservative.income)}, 비용 {pct(PRESET_RATIOS.optimistic.expense)}/{pct(PRESET_RATIOS.conservative.expense)}를 적용한{' '}
            <strong>임의 가정</strong>이며 통계적 예측이 아니에요. 실제 견적·시세에 맞게 직접 조정해 주세요.
          </p>
          {summary.confidence !== 'complete' && (
            <p className="mt-1">현재 미확정·미입력 항목은 모든 시나리오에서 제외된 상태예요.</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {scenarios.map((r) => (
          <ResultCard key={r.key} result={r} unit={unit} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card icon={<BarChart3 size={18} />} title="시나리오별 예상 잔여 현금" subtitle="음수(부족)는 붉은색으로 표시돼요.">
          <ScenarioNetCashChart results={scenarios} unit={unit} />
        </Card>
        <Card icon={<BarChart3 size={18} />} title="회수 자금 vs 지출" subtitle="시나리오별 들어오는 돈과 나가는 돈">
          <ScenarioFlowChart results={scenarios} unit={unit} />
        </Card>
      </div>

      <Card
        icon={<SlidersHorizontal size={18} />}
        title="시나리오 조정"
        subtitle="슬라이더 또는 직접 입력으로 조정하면 결과와 그래프가 즉시 갱신돼요."
        action={
          <button type="button" onClick={actions.resetScenarios} className="flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink">
            <RotateCcw size={13} /> 초기화
          </button>
        }
      >
        <div className="mb-5 max-w-sm">
          <SegmentedControl
            ariaLabel="조정할 시나리오"
            value={editing}
            onChange={setEditing}
            options={[
              { value: 'optimistic', label: '낙관적 시나리오' },
              { value: 'conservative', label: '보수적 시나리오' },
            ]}
          />
        </div>
        <div className="space-y-5">
          {SCENARIO_VARIABLES.map((v) => {
            const adj = state.scenarios[editing][v.key]
            const value = resolveAdjustment(adj, base[v.key])
            const max = sliderMax(base[v.key], value)
            const step = Math.max(10_000, Math.round(max / 200 / 10_000) * 10_000)
            const delta = value - base[v.key]
            const effect = v.direction === 'income' ? delta : -delta
            return (
              <div key={v.key} className="rounded-2xl bg-surface/60 p-4">
                <div className="mb-2.5 flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="flex items-center gap-1.5 text-sm font-medium text-ink">
                      {v.label}
                      <Badge tone={v.direction === 'income' ? 'gain' : 'loss'}>{v.direction === 'income' ? '수익' : '비용'}</Badge>
                    </p>
                    <p className="tabular mt-0.5 text-xs text-ink-muted">
                      기본 {formatMoney(base[v.key], unit)} ·{' '}
                      {adj.mode === 'ratio' ? `비율 ${pct(adj.ratio)} (임의 가정)` : '직접 설정'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {adj.mode === 'fixed' && (
                      <button
                        type="button"
                        onClick={() =>
                          actions.setScenarioAdjustment(editing, v.key, { mode: 'ratio', ratio: PRESET_RATIOS[editing][v.direction] })
                        }
                        className="text-xs font-medium text-brand-600 hover:underline"
                      >
                        프리셋 비율로
                      </button>
                    )}
                    <span className={`tabular text-xs font-semibold ${effect > 0 ? 'text-gain-600' : effect < 0 ? 'text-loss-600' : 'text-ink-muted'}`}>
                      잔여 현금 {formatSignedMoney(effect, unit)}
                    </span>
                  </div>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <input
                    type="range"
                    min={0}
                    max={max}
                    step={step}
                    value={Math.min(value, max)}
                    aria-label={`${v.label} 슬라이더`}
                    onChange={(e) => setFixed(v.key, Number(e.target.value))}
                    className={`h-2 flex-1 cursor-pointer ${v.direction === 'income' ? 'accent-gain-500' : 'accent-loss-500'}`}
                  />
                  <AmountInput value={value} onCommit={(n) => setFixed(v.key, n)} />
                </div>
              </div>
            )
          })}
        </div>
        <p className="tabular mt-4 text-right text-sm text-ink-soft">
          {editingResult.label} 시나리오 잔여 현금{' '}
          <strong className={editingResult.netCash < 0 ? 'text-loss-600' : 'text-ink'}>{formatMoney(editingResult.netCash, unit)}</strong>
        </p>
        {unresolvedBases.length > 0 && (
          <p className="mt-2 text-xs text-ink-muted">
            {unresolvedBases.map((v) => v.label).join(', ')}은(는) 미확정·미입력이라 기본값 0원에서 비율이 적용돼요. 직접 금액을 설정해 보세요.
          </p>
        )}
      </Card>

      <Card title="지출·수익 항목 변화" subtitle="기본 시나리오 대비 각 항목 금액">
        <div className="-mx-1 overflow-x-auto">
          <table className="tabular w-full min-w-[480px] text-[13px]">
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-muted">
                <th className="px-1 py-2 font-medium">항목</th>
                {scenarios.map((s) => (
                  <th key={s.key} className="px-1 py-2 text-right font-medium">
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {SCENARIO_VARIABLES.map((v) => (
                <tr key={v.key}>
                  <td className="px-1 py-2.5 text-ink-soft">{v.label}</td>
                  {scenarios.map((s) => {
                    const d = s.values[v.key] - base[v.key]
                    return (
                      <td key={s.key} className="px-1 py-2.5 text-right text-ink">
                        {formatMoney(s.values[v.key], unit)}
                        {s.key !== 'base' && d !== 0 && (
                          <span className="block text-xs text-ink-muted">{formatSignedMoney(d, unit)}</span>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
              <tr className="font-semibold">
                <td className="px-1 py-2.5 text-ink">예상 잔여 현금</td>
                {scenarios.map((s) => (
                  <td key={s.key} className={`px-1 py-2.5 text-right ${s.netCash < 0 ? 'text-loss-600' : 'text-ink'}`}>
                    {formatMoney(s.netCash, unit)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card icon={<Zap size={18} />} title="결과에 가장 큰 영향을 주는 변수" subtitle="낙관~보수 시나리오 사이 잔여 현금 변동폭">
          <ul className="space-y-3">
            {impacts.map((imp, i) => (
              <li key={imp.variable}>
                <div className="mb-1 flex justify-between text-[13px]">
                  <span className={i === 0 ? 'font-semibold text-ink' : 'text-ink-soft'}>
                    {i + 1}. {imp.label}
                  </span>
                  <span className="tabular text-ink">{formatMoney(imp.swing, unit)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-surface">
                  <div
                    className="h-full rounded-full bg-brand-500 transition-[width] duration-500"
                    style={{ width: `${(imp.swing / maxSwing) * 100}%`, opacity: i === 0 ? 1 : 0.45 }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card
          icon={summary.netCash < 0 ? <AlertOctagon size={18} className="text-loss-600" /> : <Target size={18} />}
          title={summary.netCash < 0 ? '부족액을 메우려면' : '잔여 현금이 음수가 되는 조건'}
          subtitle="다른 항목은 기본값으로 두고 한 항목만 바뀐다고 가정했을 때"
        >
          <ul className="space-y-2.5 text-[13px] leading-relaxed">
            {breakEven.map((c) => (
              <li key={c.variable} className="rounded-xl bg-surface px-3.5 py-2.5 text-ink-soft">
                <BreakEvenText cond={c} netCash={summary.netCash} unit={unit} />
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* 선택한 시나리오 가정에 따른 날짜별 현금흐름 (대출 원금·이자·잔여 채무는 조정하지 않음) */}
      <CashFlowCard finance={finance} defaultScenario="conservative" />
    </RevealGroup>
  )

  function setFixed(variable: ScenarioVariable, amount: number) {
    actions.setScenarioAdjustment(editing, variable, { mode: 'fixed', amount })
  }
}

function BreakEvenText({
  cond,
  netCash,
  unit,
}: {
  cond: ReturnType<typeof findBreakEvenConditions>[number]
  netCash: number
  unit: DisplayUnit
}) {
  const label = <strong className="text-ink">{cond.label}</strong>
  const amt = (n: number) => <strong className="tabular text-ink">{formatMoney(n, unit)}</strong>
  if (netCash >= 0) {
    if (cond.direction === 'income') {
      return cond.threshold === null ? (
        <>{label}이(가) 0원이 되어도 잔여 현금은 음수가 되지 않아요.</>
      ) : (
        <>{label}이(가) {amt(cond.threshold)} 미만이면 부족해져요. (기본 {formatMoney(cond.baseValue, unit)})</>
      )
    }
    return <>{label}이(가) {amt(cond.threshold ?? 0)}을(를) 넘으면 부족해져요. (기본 {formatMoney(cond.baseValue, unit)})</>
  }
  if (cond.direction === 'income') {
    return <>{label}이(가) {amt(cond.threshold ?? 0)} 이상이어야 부족액이 사라져요.</>
  }
  return cond.threshold === null ? (
    <>{label}을(를) 0원으로 줄여도 부족액을 모두 메울 수 없어요.</>
  ) : (
    <>{label}을(를) {amt(cond.threshold)} 이하로 줄이면 부족액이 사라져요.</>
  )
}
