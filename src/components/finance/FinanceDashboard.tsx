import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CircleDollarSign,
  GitCompareArrows,
  PieChart,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import type { FinanceController } from './hooks/useFinance'
import type { DisplayUnit, LineItem } from '@/lib/finance/types/finance'
import { netCashLabel } from '@/lib/finance/utils/financeCalculator'
import { formatDateKo, formatMoney } from '@/lib/finance/utils/format'
import { daysUntil } from '@/lib/finance/utils/taxDeadlineCalculator'
import { CashFlowCard } from './CashFlowCard'
import { ExpenseBreakdownChart } from './FinancialCharts'
import { Badge } from './ui/Badge'
import { Card } from './ui/Card'
import { Money } from './ui/Money'

export type FinanceTab = 'dashboard' | 'input' | 'scenario' | 'tax'

function StatusValue({ item, unit }: { item: LineItem; unit: DisplayUnit }) {
  if (item.status === 'unknown') return <Badge tone="caution">미확정</Badge>
  if (item.status === 'empty') return <Badge>미입력</Badge>
  if (item.status === 'notApplicable') return <span className="text-xs text-ink-muted">해당 없음</span>
  return <Money value={item.amount ?? 0} unit={unit} className="text-ink" />
}

const SOURCE_BADGE: Partial<Record<LineItem['source'], string>> = {
  photo: '사진 연동',
  actual: '실제 회수',
  subsidy: '지원금',
  depositSettlement: '공제 후',
  loanSettlement: '대출 정산',
}

/** 보증금 정산 상세 계산으로 정해지거나 조정된 금액의 근거 */
function AdjustmentNote({ adjustment: a, unit }: { adjustment: NonNullable<LineItem['adjustment']>; unit: DisplayUnit }) {
  if (a.kind === 'depositNet') {
    return (
      <p className="tabular mt-1 text-[11px] leading-relaxed text-ink-muted">
        계약 {formatMoney(a.contractDeposit, unit)} − 공제 예정 {formatMoney(a.totalDeduction, unit)}
        {a.excessDeduction > 0 && <span className="text-loss-600"> · 추가 정산 가능 {formatMoney(a.excessDeduction, unit)} (미포함)</span>}
        {a.hasUnknownDeduction && <span className="text-caution-700"> · 미확정 공제 제외</span>}
      </p>
    )
  }
  if (a.kind === 'loanSettlement') {
    return (
      <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] leading-relaxed text-ink-muted">
        대출 {a.loanCount}건 상세 계산 · 이자·수수료는 별도 항목
        {a.errorCount > 0 && <Badge tone="loss">입력 오류 {a.errorCount}건 제외</Badge>}
        {a.incompleteCount > 0 && <Badge tone="caution">일부 미반영 {a.incompleteCount}건</Badge>}
      </p>
    )
  }
  return (
    <p className="tabular mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] leading-relaxed text-ink-muted">
      입력 {formatMoney(a.enteredAmount, unit)} 중 보증금 공제분 {formatMoney(a.excludedAmount, unit)} 제외
      {!a.confirmed && <Badge tone="caution">중복 확인 필요</Badge>}
    </p>
  )
}

function LineList({ items, unit }: { items: LineItem[]; unit: DisplayUnit }) {
  return (
    <ul className="divide-y divide-line text-[13px]">
      {items
        .filter((i) => i.status !== 'notApplicable')
        .map((i) => (
          <li key={i.key} className="py-2.5">
            <div className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-1.5 text-ink-soft">
                <span className="truncate">{i.label}</span>
                {SOURCE_BADGE[i.source] && <Badge tone="brand">{SOURCE_BADGE[i.source]}</Badge>}
              </span>
              <StatusValue item={i} unit={unit} />
            </div>
            {i.adjustment && <AdjustmentNote adjustment={i.adjustment} unit={unit} />}
          </li>
        ))}
    </ul>
  )
}

export function FinanceDashboard({ finance, onNavigate }: { finance: FinanceController; onNavigate: (tab: FinanceTab) => void }) {
  const { summary, scenarios, taxFilings, state } = finance
  const unit = state.displayUnit
  const negative = summary.netCash < 0
  const taxPending = summary.confidence === 'taxPending'
  const upcoming = taxFilings.filter((f) => f.deadline.adjustedDate).slice(0, 3)
  const undated = taxFilings.filter((f) => !f.deadline.adjustedDate).length
  const optimistic = scenarios.find((s) => s.key === 'optimistic')!
  const conservative = scenarios.find((s) => s.key === 'conservative')!

  return (
    <div className="space-y-5">
      {/* 1. 대표 카드 */}
      <section
        className={`relative overflow-hidden rounded-[var(--radius-card)] p-6 text-white shadow-lg sm:p-8 ${
          negative ? 'bg-gradient-to-br from-loss-600 to-loss-700' : 'bg-gradient-to-br from-brand-700 to-brand-900'
        }`}
      >
        <div className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute -right-4 -bottom-24 h-48 w-48 rounded-full bg-white/5" />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium text-white/80">{netCashLabel(summary.confidence)}</p>
            {summary.confidence !== 'complete' && (
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium">확정 금액 아님</span>
            )}
          </div>
          <p className="tabular mt-2 text-[34px] leading-tight font-semibold tracking-tight sm:text-5xl">
            {negative && <span className="mr-2 align-middle text-base font-semibold sm:text-lg">부족액</span>}
            {formatMoney(Math.abs(summary.netCash), unit)}
          </p>
          <p className="tabular mt-3 text-[13px] text-white/75">
            회수·보유 {formatMoney(summary.totalAssets, unit)} − 지출·상환 {formatMoney(summary.totalExpenses, unit)}
          </p>
          {taxPending && (
            <p className="mt-4 rounded-xl bg-white/10 px-3.5 py-2.5 text-[13px] leading-relaxed text-white/90">
              예상 납부 세금이 {state.inputs.expenses.estimatedTax === 'unknown' ? '미확정' : '미입력'} 상태라 세금을 차감하기 전 금액입니다.
              실제 남는 현금은 이보다 적을 수 있습니다.
            </p>
          )}
          {summary.remainingLoan !== null && summary.remainingLoan > 0 && (
            <p className="mt-3 text-[13px] text-white/75">
              + 폐업 후에도 계속 상환할 대출 잔액 <strong className="text-white">{formatMoney(summary.remainingLoan, unit)}</strong> (위 금액에 미포함{summary.loanSettlement ? ` · 대출 ${summary.loanSettlement.loans.length}건 상세 계산` : ''})
            </p>
          )}
        </div>
      </section>

      {/* 1-1. 날짜별 현금흐름 (잔여 현금 합계와 별도 분석) */}
      <CashFlowCard finance={finance} onNavigateInput={() => onNavigate('input')} />

      {/* 2. 회수 / 지출 요약 */}
      <div className="grid gap-5 md:grid-cols-2">
        <Card
          icon={<TrendingUp size={18} className="text-gain-600" />}
          title="예상 회수·보유 자금"
          action={<Money value={summary.totalAssets} unit={unit} className="text-lg font-semibold text-gain-600" />}
        >
          <LineList items={summary.assetItems} unit={unit} />
        </Card>
        <Card
          icon={<TrendingDown size={18} className="text-loss-600" />}
          title="예상 지출·상환 예정액"
          action={<Money value={summary.totalExpenses} unit={unit} className="text-lg font-semibold text-loss-600" />}
        >
          <LineList items={summary.expenseItems} unit={unit} />
        </Card>
      </div>

      {/* 3. 지출 구성 + 미확정 항목 */}
      <div className="grid gap-5 lg:grid-cols-5">
        <Card
          className="lg:col-span-3"
          icon={<PieChart size={18} />}
          title="폐업 비용 구성"
          subtitle={
            summary.largestExpense
              ? `가장 큰 비용은 '${summary.largestExpense.label}'로 전체 지출의 ${(summary.largestExpense.ratio * 100).toFixed(1)}%입니다.`
              : '지출 항목을 입력하면 구성 비율을 보여드립니다.'
          }
        >
          <ExpenseBreakdownChart data={summary.expenseBreakdown} unit={unit} />
        </Card>
        <Card
          className="lg:col-span-2"
          icon={<AlertTriangle size={18} className="text-caution-500" />}
          title="계산에 반영되지 않은 항목"
          subtitle="미확정·미입력 항목은 0원으로 보지 않고 결과에서 제외했습니다."
        >
          {summary.unresolvedItems.length === 0 ? (
            <p className="rounded-xl bg-gain-50 p-3.5 text-[13px] text-gain-700">모든 항목이 입력되었습니다.</p>
          ) : (
            <ul className="space-y-2">
              {summary.unresolvedItems.map((i) => (
                <li key={i.key} className="flex items-center justify-between gap-2 rounded-xl bg-surface px-3.5 py-2.5 text-[13px]">
                  <span className="min-w-0 truncate text-ink-soft">
                    {i.label}
                    <span className="ml-1.5 text-[11px] text-ink-muted">{i.category === 'asset' ? '회수' : '지출'}</span>
                  </span>
                  {i.status === 'unknown' ? <Badge tone="caution">미확정</Badge> : <Badge>미입력</Badge>}
                </li>
              ))}
            </ul>
          )}
          <button type="button" onClick={() => onNavigate('input')} className="mt-4 flex items-center gap-1 text-[13px] font-medium text-brand-600 hover:underline">
            재무정보 입력하기 <ArrowRight size={14} />
          </button>
        </Card>
      </div>

      {/* 4. 세금 신고 일정 */}
      <Card
        icon={<CalendarClock size={18} />}
        title="다가오는 세금 신고 일정"
        subtitle="기본 법정기한 기준이며, 음력 공휴일 등은 홈택스에서 최종 확인하세요."
        action={
          <button type="button" onClick={() => onNavigate('tax')} className="flex items-center gap-1 text-[13px] font-medium text-brand-600 hover:underline">
            전체 보기 <ArrowRight size={14} />
          </button>
        }
      >
        {upcoming.length === 0 ? (
          <p className="rounded-xl bg-surface p-4 text-[13px] text-ink-muted">
            폐업 예정일을 입력하면 부가가치세·종합소득세 기본 법정기한을 계산합니다.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-3">
            {upcoming.map((f) => {
              const d = daysUntil(f.deadline.adjustedDate!)
              const done = !!state.checklist[f.id]
              return (
                <li key={f.id} className={`rounded-2xl border p-4 ${done ? 'border-gain-100 bg-gain-50/50' : 'border-line'}`}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    {done ? (
                      <Badge tone="gain">완료</Badge>
                    ) : (
                      <Badge tone={d < 0 ? 'loss' : d <= 30 ? 'caution' : 'brand'}>{d < 0 ? `${-d}일 지남` : d === 0 ? '오늘' : `D-${d}`}</Badge>
                    )}
                    <span className="text-[11px] text-ink-muted">{f.deadline.kind === 'adjusted' ? '휴일 보정' : '기본 법정기한'}</span>
                  </div>
                  <p className="text-sm font-semibold text-ink">{f.name}</p>
                  <p className="tabular mt-1 text-[13px] text-ink-soft">{formatDateKo(f.deadline.adjustedDate!)}</p>
                </li>
              )
            })}
          </ul>
        )}
        {undated > 0 && <p className="mt-3 text-xs text-ink-muted">이 외에 날짜를 단정할 수 없어 확인이 필요한 신고·검토 항목 {undated}건이 있습니다.</p>}
      </Card>

      {/* 5. 시나리오 이동 */}
      <button
        type="button"
        onClick={() => onNavigate('scenario')}
        className="group flex w-full flex-col gap-4 rounded-[var(--radius-card)] border border-brand-100 bg-brand-50 p-5 text-left transition-colors hover:border-brand-200 sm:flex-row sm:items-center sm:justify-between sm:p-6"
      >
        <div className="flex items-start gap-3">
          <span className="rounded-xl bg-card p-2.5 text-brand-600 shadow-sm">
            <GitCompareArrows size={20} />
          </span>
          <div>
            <p className="text-[15px] font-semibold text-brand-900">조건이 바뀌면 얼마나 달라질까요?</p>
            <p className="tabular mt-1 text-[13px] text-brand-700">
              현재 설정 기준 잔여 현금 범위: {formatMoney(conservative.netCash, unit)} ~ {formatMoney(optimistic.netCash, unit)}
            </p>
          </div>
        </div>
        <span className="flex items-center gap-1 self-end text-sm font-semibold text-brand-600 sm:self-auto">
          시나리오 비교 <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
        </span>
      </button>

      <p className="flex items-center justify-center gap-1.5 pt-1 text-center text-[11px] text-ink-muted">
        <CircleDollarSign size={12} /> 입력값을 기반으로 한 단순 시뮬레이션이며 세무·법률 자문이 아닙니다.
      </p>
    </div>
  )
}
