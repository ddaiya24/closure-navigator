import { formatManwon, formatWon, buildSparkline, supportTotalCounter } from '@/lib/dashboard'
import { ROUTES } from '@/lib/shared/routes'
import type { EstimateItem, MatchGroups, SupportEstimate } from '@/lib/support'
import { CountUp } from './CountUp'
import type { FinanceSnapshot } from './hooks/useDashboardSources'
import { useCountUp } from './hooks/useCountUp'
import type { EntranceStyle } from './hooks/useEntrance'
import { CARD_MIN_HEIGHT } from './cardHeights'
import { Card, CardHeader, EmptyBox, PillLink, TextLink } from './ui'

/* ───────── 1. 나의 폐업 로드맵 (짙은 초록) ───────── */

export interface RoadmapOverview {
  /** '2단계 임대차 정리'. 모든 단계를 마쳤으면 null */
  currentStage: string | null
  percent: number
  done: number
  total: number
  /** 마감 임박: 오늘~7일 안에 꼭 지켜야 하는 기한이 있는 할 일 (권장 시점 제외, 로드맵 요약 카드와 같은 값) */
  dueSoon: number
  /** 꼭 지켜야 하는 기한이 지난 할 일 */
  overdueRequired: number
  /** 권장 시점이 지난 할 일 */
  overdueRecommended: number
}

export function RoadmapCard({
  overview,
  motion,
  countDelay = 0,
}: {
  overview: RoadmapOverview | null
  motion?: EntranceStyle
  /** 카드가 나타나기 시작하는 시점(ms): 숫자 카운트업·막대 채우기도 이때 시작 */
  countDelay?: number
}) {
  return (
    <Card
      tone="dark"
      labelledBy="dash-roadmap"
      href={ROUTES.roadmap}
      className={`${CARD_MIN_HEIGHT.summary} justify-between gap-5 ${motion?.className ?? ''}`}
      style={motion?.style}
    >
      <CardHeader id="dash-roadmap" title="나의 폐업 로드맵" href={ROUTES.roadmap} linkLabel="폐업 로드맵으로 이동" tone="dark">
        {overview && (
          <span className="self-start rounded-full bg-white/12 px-3 py-1 text-xs font-medium text-brand-50">
            {overview.currentStage ? `지금 단계 · ${overview.currentStage}` : '모든 단계를 마쳤어요'}
          </span>
        )}
      </CardHeader>

      {!overview ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 py-4 text-center">
          <p className="font-medium text-white">상황 진단을 하면 내 폐업 로드맵이 만들어져요</p>
          <PillLink href={ROUTES.roadmap} variant="onDark">
            상황 진단 시작하기
          </PillLink>
        </div>
      ) : (
        <RoadmapProgress overview={overview} countDelay={countDelay} />
      )}
    </Card>
  )
}

/** 진행률(숫자 + 막대가 같은 값으로 함께 차오름)과 마감 숫자 3개 */
function RoadmapProgress({ overview, countDelay }: { overview: RoadmapOverview; countDelay: number }) {
  const percent = useCountUp(overview.percent, { key: 'roadmap.percent', delayMs: countDelay })
  return (
    <>
      <div className="flex flex-col gap-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-figure-lg text-white">
            <span className="sr-only">{overview.percent}%</span>
            <span aria-hidden="true">{Math.round(percent)}%</span>
          </span>
          <span className="tabular text-sm text-brand-100">
            할 일 {overview.total}개 중 {overview.done}개 완료
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={overview.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`폐업 로드맵 진행률 ${overview.percent}%`}
          className="h-2.5 w-full overflow-hidden rounded-full bg-white/15"
        >
          {/* 너비 대신 transform으로 왼쪽부터 채운다 (레이아웃을 다시 계산하지 않게) */}
          <div
            className="h-full w-full origin-left rounded-full bg-brand-50"
            style={{ transform: `scaleX(${percent / 100})` }}
          />
        </div>
      </div>

      <dl className="grid grid-cols-3 gap-2 border-t border-white/15 pt-4">
        <RoadmapCount label="마감 임박" value={overview.dueSoon} countKey="roadmap.dueSoon" countDelay={countDelay} />
        <RoadmapCount label="마감 지남" value={overview.overdueRequired} countKey="roadmap.overdue" countDelay={countDelay} />
        <RoadmapCount
          label="권장 시점 지남"
          value={overview.overdueRecommended}
          countKey="roadmap.late"
          countDelay={countDelay}
        />
      </dl>
    </>
  )
}

function RoadmapCount({
  label,
  value,
  countKey,
  countDelay,
}: {
  label: string
  value: number
  countKey: string
  countDelay: number
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-brand-100">{label}</dt>
      <dd className="text-figure-sm text-white">
        <CountUp value={value} countKey={countKey} delayMs={countDelay} />
      </dd>
    </div>
  )
}

/* ───────── 2. 예상 정산 잔액 ───────── */

const CONFIDENCE_NOTE = {
  complete: '',
  taxPending: '세금 차감 전 · ',
  partial: '일부 항목 미반영 · ',
} as const

export function SettlementCard({
  finance,
  motion,
  countDelay = 0,
}: {
  finance: FinanceSnapshot | null
  motion?: EntranceStyle
  countDelay?: number
}) {
  const ready = finance?.entered ? finance : null
  return (
    <Card
      labelledBy="dash-settlement"
      href={ROUTES.simulator}
      className={`${CARD_MIN_HEIGHT.summary} justify-between ${motion?.className ?? ''}`}
      style={motion?.style}
    >
      <CardHeader id="dash-settlement" title="예상 정산 잔액" href={ROUTES.simulator} linkLabel="재무·세금으로 이동">
        {ready && ready.summary.confidence !== 'complete' && (
          <span className="self-start rounded-full bg-raised px-2.5 py-0.5 text-xs font-medium text-ink-soft">
            확정 금액 아님
          </span>
        )}
      </CardHeader>

      {!ready ? (
        <EmptyBox action={<PillLink href={ROUTES.financeInput}>재무정보 입력</PillLink>}>
          재무정보를 입력하면 폐업 후 남는 돈을 계산해요
        </EmptyBox>
      ) : (
        <>
          <div className="flex flex-col gap-1">
            <span className={`text-figure ${ready.summary.netCash < 0 ? 'text-danger' : 'text-ink'}`}>
              <CountUp value={ready.summary.netCash} countKey="settlement.netCash" delayMs={countDelay} format={formatWon} />
            </span>
            <p className="tabular text-xs text-ink-muted">
              {CONFIDENCE_NOTE[ready.summary.confidence]}회수 {formatWon(ready.summary.totalAssets)} − 지출{' '}
              {formatWon(ready.summary.totalExpenses)}
            </p>
          </div>

          <BalanceChart balances={ready.balances} />

          <div className="flex flex-col gap-3">
            <p className="tabular text-xs text-ink-soft">
              폐업 후 남는 대출{' '}
              <span className="font-semibold text-ink">
                {ready.summary.remainingLoan === null ? '미입력' : formatWon(ready.summary.remainingLoan)}
              </span>
            </p>
            <div className="grid grid-cols-2 gap-2">
              <PillLink href={ROUTES.financeInput}>재무정보 입력</PillLink>
              <PillLink href={ROUTES.financeScenario} variant="outline">
                시나리오 비교
              </PillLink>
            </div>
          </div>
        </>
      )}
    </Card>
  )
}

const CHART_W = 320
const CHART_H = 72

/** 날짜별 예상 잔액 흐름. 날짜가 정해진 현금 이동이 없으면 안내 문구 */
function BalanceChart({ balances }: { balances: number[] }) {
  const line = buildSparkline(balances, CHART_W, CHART_H)
  if (!line) {
    return (
      <p className="rounded-[var(--radius-box)] bg-surface px-4 py-3 text-xs text-ink-muted">
        보증금 반환·대출 상환 날짜를 넣으면 날짜별 잔액 흐름이 보여요
      </p>
    )
  }
  return (
    <div className="h-24 w-full rounded-[var(--radius-box)] bg-surface px-2 pt-3 pb-1">
      <svg
        viewBox={`0 0 ${CHART_W} ${CHART_H}`}
        preserveAspectRatio="none"
        className="h-full w-full overflow-visible"
        role="img"
        aria-label={`날짜별 예상 정산 잔액 흐름: 시작 ${formatWon(balances[0])}, 마지막 ${formatWon(balances[balances.length - 1])}`}
      >
        <path d={line.area} className="fill-brand-50" />
        <path
          d={line.line}
          fill="none"
          className="stroke-brand-700"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <circle cx={line.last.x} cy={line.last.y} r={4} className="fill-brand-700" />
      </svg>
    </div>
  )
}

/* ───────── 3. 받을 수 있는 지원금 ───────── */

export interface SupportOverviewData {
  groups: MatchGroups
  estimate: SupportEstimate
}

function amountText(item: EstimateItem) {
  return `${item.basis === 'max' ? '최대' : '약'} ${formatManwon(item.amount)}`
}

export function SupportCard({
  support,
  motion,
  countDelay = 0,
}: {
  support: SupportOverviewData | null
  motion?: EntranceStyle
  countDelay?: number
}) {
  return (
    <Card
      labelledBy="dash-support"
      href={ROUTES.supportMatching}
      className={`${CARD_MIN_HEIGHT.summary} justify-between ${motion?.className ?? ''}`}
      style={motion?.style}
    >
      <CardHeader id="dash-support" title="받을 수 있는 지원금" href={ROUTES.supportMatching} linkLabel="지원제도로 이동" />

      {!support ? (
        <EmptyBox action={<PillLink href={ROUTES.roadmap}>상황 진단 시작하기</PillLink>}>
          상황 진단을 하면 받을 수 있는 지원제도를 찾아드려요
        </EmptyBox>
      ) : (
        <SupportSummary {...support} countDelay={countDelay} />
      )}
    </Card>
  )
}

/** 지원금 합계: 만 원으로 나누어떨어지면 만 원 단위로 세어 올라간다 (supportTotalCounter) */
function SupportTotal({ total, isMaxBased, countDelay }: { total: number; isMaxBased: boolean; countDelay: number }) {
  const { count, format } = supportTotalCounter(total, isMaxBased)
  return <CountUp value={count} countKey="support.total" delayMs={countDelay} format={format} />
}

function SupportSummary({ groups, estimate, countDelay }: SupportOverviewData & { countDelay: number }) {
  const top = [...estimate.items].sort((a, b) => b.amount - a.amount).slice(0, 2)
  return (
    <>
      <div className="flex flex-col gap-2.5">
        <span className="text-figure text-ink">
          {estimate.total > 0 ? (
            <SupportTotal total={estimate.total} isMaxBased={estimate.isMaxBased} countDelay={countDelay} />
          ) : (
            '아직 없어요'
          )}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <span className="tabular rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
            받을 수 있음 {groups.eligible.length}
          </span>
          <span className="tabular rounded-full bg-warn-soft px-3 py-1 text-xs font-semibold text-warn">
            확인 필요 {groups.check.length}
          </span>
        </div>
      </div>

      {top.length > 0 ? (
        <ul className="flex flex-col gap-2.5 border-y border-line py-2.5">
          {top.map((item) => (
            <li key={item.programId} className="flex items-center justify-between gap-2 text-sm">
              <span className="truncate font-medium text-ink">{item.programName}</span>
              <span className="tabular shrink-0 font-semibold text-brand-700">{amountText(item)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="border-y border-line py-2.5 text-sm text-ink-soft">
          {groups.check.length > 0
            ? '추가 정보를 입력하면 받을 수 있는지 확인할 수 있어요'
            : '지금 조건으로 받을 수 있는 지원제도가 없어요'}
        </p>
      )}

      <TextLink href={ROUTES.supportMatching}>추가 정보 입력하고 확인하기 →</TextLink>
    </>
  )
}
