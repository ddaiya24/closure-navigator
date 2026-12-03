'use client'

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { colors } from './styles/tokens'
import type { DisplayUnit, ExpenseShare } from '@/lib/finance/types/finance'
import type { ScenarioResult } from '@/lib/finance/types/scenario'
import { formatCompact, formatMoney, formatSignedMoney } from '@/lib/finance/utils/format'
import { MOTION, prefersReducedMotion } from '@/lib/shared/motion'

const SHORT_LABELS: Record<string, string> = {
  loanRepayment: '대출 상환',
  loanInterestFees: '대출 이자·수수료',
  demolition: '철거·원상복구',
  unpaidRent: '미지급 임대료',
  employeeSettlement: '직원 정산',
  contractPenalty: '해지 위약금',
  otherExpense: '기타 지출',
  estimatedTax: '예상 세금',
}

/** 지출 항목별 구성 — 단일 색상 가로 막대 (항목명·금액·비율 직접 표시) */
export function ExpenseBreakdownChart({ data, unit }: { data: ExpenseShare[]; unit: DisplayUnit }) {
  if (data.length === 0) {
    return <p className="py-8 text-center text-sm text-ink-muted">입력된 지출 항목이 없어요.</p>
  }
  const max = data[0].amount
  return (
    <ul className="space-y-3.5" aria-label="지출 항목별 구성">
      {data.map((d, i) => (
        <li key={d.key}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px]">
            <span className={`truncate ${i === 0 ? 'font-semibold text-ink' : 'text-ink-soft'}`}>{SHORT_LABELS[d.key] ?? d.label}</span>
            <span className="tabular shrink-0 text-ink">
              {formatMoney(d.amount, unit)}
              <span className="ml-1.5 inline-block w-11 text-right text-ink-muted">{(d.ratio * 100).toFixed(1)}%</span>
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-surface">
            <div
              className="h-full rounded-full transition-[width] duration-500 ease-out"
              style={{ width: `${Math.max(2, (d.amount / max) * 100)}%`, background: i === 0 ? colors.brand : colors.brandSoft }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

interface TooltipPayload {
  payload: { label: string; netCash: number; diffFromBase: number; totalAssets: number; totalExpenses: number }
}

function ScenarioTooltip({ active, payload, unit }: { active?: boolean; payload?: TooltipPayload[]; unit: DisplayUnit }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="rounded-xl border border-line bg-card px-3.5 py-2.5 text-xs shadow-lg">
      <p className="mb-1.5 font-semibold text-ink">{p.label} 시나리오</p>
      <dl className="tabular grid grid-cols-[auto_auto] gap-x-4 gap-y-1">
        <dt className="text-ink-muted">회수 자금</dt>
        <dd className="text-right text-ink">{formatMoney(p.totalAssets, unit)}</dd>
        <dt className="text-ink-muted">지출·상환</dt>
        <dd className="text-right text-ink">{formatMoney(p.totalExpenses, unit)}</dd>
        <dt className="text-ink-muted">잔여 현금</dt>
        <dd className={`text-right font-semibold ${p.netCash < 0 ? 'text-loss-600' : 'text-ink'}`}>{formatMoney(p.netCash, unit)}</dd>
        <dt className="text-ink-muted">기본 대비</dt>
        <dd className="text-right text-ink">{formatSignedMoney(p.diffFromBase, unit)}</dd>
      </dl>
    </div>
  )
}

const axisProps = {
  tick: { fill: colors.muted, fontSize: 12 },
  axisLine: false,
  tickLine: false,
} as const

/** 시나리오별 예상 잔여 현금 막대그래프 */
export function ScenarioNetCashChart({ results, unit }: { results: ScenarioResult[]; unit: DisplayUnit }) {
  const data = results.map((r) => ({ ...r, label: r.label }))
  return (
    <div className="h-64 w-full sm:h-72 [&_[tabindex='-1']:focus]:outline-none">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 28, right: 8, bottom: 4, left: 0 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke={colors.line} strokeDasharray="0" />
          <XAxis dataKey="label" {...axisProps} tick={{ fill: '#4a5468', fontSize: 13, fontWeight: 500 }} />
          <YAxis {...axisProps} width={56} tickFormatter={formatCompact} />
          <ReferenceLine y={0} stroke={colors.muted} />
          <Tooltip cursor={{ fill: 'rgba(44,74,128,0.06)' }} content={<ScenarioTooltip unit={unit} />} />
          <Bar dataKey="netCash" name="예상 잔여 현금" radius={[4, 4, 4, 4]} maxBarSize={72} animationDuration={MOTION.countUpMs} isAnimationActive={!prefersReducedMotion()}>
            {data.map((d) => (
              <Cell key={d.key} fill={d.netCash < 0 ? colors.loss : d.key === 'base' ? colors.brand : colors.brandSoft} />
            ))}
            <LabelList
              dataKey="netCash"
              position="top"
              formatter={(v) => formatCompact(Number(v))}
              // 큰 수치 라벨 글꼴·굵기는 globals.css의 차트 규칙(.recharts-label-list → Wanted Sans 700)
              style={{ fill: '#1a2233', fontSize: 12 }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/** 시나리오별 회수 자금 vs 지출 비교 */
export function ScenarioFlowChart({ results, unit }: { results: ScenarioResult[]; unit: DisplayUnit }) {
  return (
    <div className="h-64 w-full sm:h-72 [&_[tabindex='-1']:focus]:outline-none">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={results} margin={{ top: 8, right: 8, bottom: 4, left: 0 }} barGap={2} barCategoryGap="24%">
          <CartesianGrid vertical={false} stroke={colors.line} />
          <XAxis dataKey="label" {...axisProps} tick={{ fill: '#4a5468', fontSize: 13, fontWeight: 500 }} />
          <YAxis {...axisProps} width={56} tickFormatter={formatCompact} />
          <Tooltip
            cursor={{ fill: 'rgba(44,74,128,0.06)' }}
            formatter={(v, name) => [formatMoney(Number(v), unit), name]}
            contentStyle={{ borderRadius: 12, border: `1px solid ${colors.line}`, fontSize: 12 }}
          />
          <Legend itemSorter="dataKey" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: '#4a5468' }} />
          <Bar dataKey="totalAssets" name="회수·보유 자금" fill={colors.brand} radius={[4, 4, 0, 0]} maxBarSize={40} animationDuration={MOTION.countUpMs} isAnimationActive={!prefersReducedMotion()} />
          <Bar dataKey="totalExpenses" name="지출·상환 예정액" fill={colors.muted} radius={[4, 4, 0, 0]} maxBarSize={40} animationDuration={MOTION.countUpMs} isAnimationActive={!prefersReducedMotion()} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
