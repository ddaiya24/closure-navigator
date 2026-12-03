'use client'

import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { colors } from './styles/tokens'
import type { CashFlowDay, CashFlowSimulation } from '@/lib/finance/types/cashflow'
import type { DisplayUnit } from '@/lib/finance/types/finance'
import { axisValueToDate, dateToAxisValue } from '@/lib/finance/utils/cashFlow'
import { formatCompact, formatDateKo, formatMoney } from '@/lib/finance/utils/format'
import { MOTION, prefersReducedMotion } from '@/lib/shared/motion'

interface Point {
  x: number
  date: string
  balance: number
  isStart: boolean
  day?: CashFlowDay
}

const shortDate = (date: string) => {
  const [, m, d] = date.split('-').map(Number)
  return `${m}/${d}`
}

const axisProps = { tick: { fill: colors.muted, fontSize: 12 }, axisLine: false, tickLine: false } as const

/** 날짜별 예상 현금 잔액 (계단형 선 그래프) */
export function CashFlowChart({
  simulation,
  closureDate,
  unit,
}: {
  simulation: CashFlowSimulation
  closureDate: string | null
  unit: DisplayUnit
}) {
  const data: Point[] = simulation.points.map((p) => ({
    x: dateToAxisValue(p.date),
    date: p.date,
    balance: p.balance,
    isStart: p.isStart,
    day: p.isStart ? undefined : simulation.days.find((d) => d.date === p.date),
  }))
  const firstX = data[0].x
  const lastX = data[data.length - 1].x
  const inRange = (date: string | null): date is string => !!date && dateToAxisValue(date) >= firstX && dateToAxisValue(date) <= lastX
  const yMin = Math.min(0, ...data.map((d) => d.balance))

  // 주요 이벤트: 보증금 반환일·대출 상환일
  const markers = simulation.days.flatMap((d) => {
    const kinds = new Set(d.events.map((e) => e.kind))
    const out: { date: string; label: string; color: string }[] = []
    if (kinds.has('deposit')) out.push({ date: d.date, label: '보증금', color: colors.brand })
    if (d.events.some((e) => e.kind === 'loan' && e.id.endsWith(':principal'))) out.push({ date: d.date, label: '대출', color: colors.muted })
    return out
  })

  const ticks = data.length <= 7 ? [...new Set(data.map((d) => d.x))] : undefined

  return (
    <div className="h-64 w-full sm:h-80 [&_[tabindex='-1']:focus]:outline-none" role="img" aria-label="날짜별 예상 현금 잔액 그래프">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 22, right: 12, bottom: 4, left: 0 }}>
          <CartesianGrid vertical={false} stroke={colors.line} />
          <XAxis
            dataKey="x"
            type="number"
            scale="time"
            domain={['dataMin', 'dataMax']}
            ticks={ticks}
            padding={{ left: 14, right: 14 }}
            tickFormatter={(v) => shortDate(axisValueToDate(Number(v)))}
            {...axisProps}
          />
          <YAxis {...axisProps} width={52} tickFormatter={formatCompact} domain={['auto', 'auto']} />

          {simulation.shortageRanges.map((r) => (
            <ReferenceArea
              key={r.start}
              x1={dateToAxisValue(r.start)}
              x2={r.end ? dateToAxisValue(r.end) : lastX}
              y1={yMin}
              y2={0}
              fill={colors.loss}
              fillOpacity={0.1}
              ifOverflow="hidden"
            />
          ))}
          {/* 0원 기준선 — 잔액이 모두 양수여도 축에 0이 포함되도록 */}
          <ReferenceLine y={0} stroke={colors.muted} strokeWidth={1.5} ifOverflow="extendDomain" />

          {markers.map((m) => (
            <ReferenceLine
              key={`${m.date}-${m.label}`}
              x={dateToAxisValue(m.date)}
              stroke={m.color}
              strokeDasharray="3 3"
              strokeOpacity={0.7}
              // 그래프 끝에서도 잘리지 않도록 선 왼쪽에 표시 (같은 날이면 보증금은 위, 대출은 아래)
              label={{ value: m.label, position: m.label === '대출' ? 'insideBottomRight' : 'insideTopRight', fill: m.color, fontSize: 12 }}
            />
          ))}
          {inRange(closureDate) && (
            <ReferenceLine
              x={dateToAxisValue(closureDate)}
              stroke={colors.brand}
              strokeDasharray="5 3"
              label={{ value: '폐업 예정일', position: 'top', fill: colors.brand, fontSize: 12 }}
            />
          )}

          <Tooltip content={<CashFlowTooltip unit={unit} />} cursor={{ stroke: colors.brandSoft }} />
          <Line
            type="stepAfter"
            dataKey="balance"
            name="예상 현금 잔액"
            stroke={colors.brand}
            strokeWidth={2}
            // 처음 보일 때 선이 왼쪽에서 오른쪽으로 그려지고, 값이 바뀌면 이전 모양에서 새 모양으로 (동작 줄이기면 끔, 2026-12-03)
            isAnimationActive={!prefersReducedMotion()}
            animationDuration={MOTION.countUpMs}
            animationEasing="ease-out"
            dot={(props: { cx?: number; cy?: number; payload?: Point; index?: number }) => (
              <circle
                key={props.index}
                cx={props.cx}
                cy={props.cy}
                r={props.payload?.isStart ? 3 : 4}
                fill={props.payload && props.payload.balance < 0 ? colors.loss : '#fff'}
                stroke={props.payload && props.payload.balance < 0 ? colors.loss : colors.brand}
                strokeWidth={2}
              />
            )}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

function CashFlowTooltip({ active, payload, unit }: { active?: boolean; payload?: { payload: Point }[]; unit: DisplayUnit }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="max-w-[260px] rounded-xl border border-line bg-card px-3 py-2.5 text-xs shadow-lg">
      <p className="font-semibold text-ink">
        {formatDateKo(p.date)}
        {p.isStart && ' · 기준일 시작'}
      </p>
      <p className={`tabular mt-0.5 font-semibold ${p.balance < 0 ? 'text-loss-600' : 'text-brand-700'}`}>
        {p.balance < 0 ? '부족 ' : '잔액 '}
        {formatMoney(Math.abs(p.balance), unit)}
      </p>
      {p.isStart && <p className="mt-1 text-ink-muted">현재 보유 현금·예금 (시작 잔액)</p>}
      {p.day && (
        <ul className="mt-1.5 space-y-0.5 border-t border-line pt-1.5">
          {p.day.events.map((e) => (
            <li key={e.id} className="flex justify-between gap-3">
              <span className="truncate text-ink-soft">{e.label}</span>
              <span className={`tabular shrink-0 ${e.direction === 'in' ? 'text-gain-600' : 'text-loss-600'}`}>
                {e.direction === 'in' ? '+' : '−'}
                {formatMoney(e.amount!, unit)}
              </span>
            </li>
          ))}
          {p.day.intradayShortagePossible && <li className="pt-1 text-caution-700">같은 날 입출금 순서에 따라 일시 부족 가능</li>}
        </ul>
      )}
    </div>
  )
}
