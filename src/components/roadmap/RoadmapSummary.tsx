import { formatDday, formatShortDate } from '@/lib/roadmap/logic/format'
import type { ItemFilter } from '@/lib/roadmap/logic/stageView'
import type { DeadlineEntry, OverdueLevel, ProgressRate } from '@/lib/roadmap/logic/stats'
import { ClosureDateEditor } from './ClosureDateEditor'
import { ProgressBar } from './ProgressBar'

/** 다음 주 할 일은 최대 이만큼만 (이번 주 할 일 아래에 연하게) */
const NEXT_WEEK_LIMIT = 3

interface RoadmapSummaryProps {
  closureDate: string
  overall: ProgressRate
  thisWeek: readonly DeadlineEntry[]
  /** 다음 주(8~14일 뒤) 할 일 */
  nextWeek: readonly DeadlineEntry[]
  /** 마감 임박: 이번 주 할 일 중 꼭 지켜야 하는 기한 (필터 '마감 임박'과 같은 값) */
  urgentCount: number
  /** 마감 지난 항목 수 (꼭 지켜야 하는 기한 / 권장 시점) */
  overdueCounts: Record<OverdueLevel, number>
  today: string
  /** 지금 켜진 할 일 필터 (숫자 카드의 눌림 표시) */
  activeFilter: ItemFilter
  onChangeClosureDate: (date: string) => void
  /** 숫자 카드를 누르면 같은 뜻의 할 일 필터를 켠다 */
  onFilter: (filter: ItemFilter) => void
  /** 이번 주·다음 주 할 일을 누르면 상세 패널을 연다 */
  onOpenItem: (itemId: string) => void
}

/**
 * 로드맵 상단 요약 (2026-11-30 정리).
 * - 왼쪽: 폐업 예정일·전체 진행률·숫자 카드 3개(같은 너비 한 줄, 누르면 해당 필터)
 * - 오른쪽: 이번 주 할 일 + 다음 주 할 일(연하게, 최대 3개). 넓은 화면에서 두 카드 높이를 맞춘다
 */
export function RoadmapSummary({
  closureDate,
  overall,
  thisWeek,
  nextWeek,
  urgentCount,
  overdueCounts,
  today,
  activeFilter,
  onChangeClosureDate,
  onFilter,
  onOpenItem,
}: RoadmapSummaryProps) {
  const counts: { filter: ItemFilter; value: number; label: string; tone: string }[] = [
    { filter: 'urgent', value: urgentCount, label: '마감 임박 (D-7 이내)', tone: 'rm-count--warn' },
    { filter: 'overdue', value: overdueCounts.required, label: '마감 지남', tone: 'rm-count--danger' },
    { filter: 'late', value: overdueCounts.recommended, label: '권장 시점 지남', tone: 'rm-count--late' },
  ]
  const next = nextWeek.slice(0, NEXT_WEEK_LIMIT)

  return (
    <section className="rm-summary" aria-label="요약">
      <div className="rm-card rm-summary__main">
        <ClosureDateEditor closureDate={closureDate} onChange={onChangeClosureDate} />

        <div className="rm-summary__progress">
          <div className="rm-summary__progress-head">
            <span className="rm-label">전체 진행률</span>
            <span className="rm-summary__percent">{overall.percent}%</span>
          </div>
          <ProgressBar percent={overall.percent} label="전체 진행률" size="large" />
          <p className="rm-muted">
            할 일 {overall.total}개 중 {overall.done}개 완료
          </p>
        </div>

        {/* 마감 임박은 권장 시점을 빼고 꼭 지켜야 하는 기한만 센다. 누르면 아래 할 일 목록에 같은 필터가 켜진다 */}
        <div className="rm-summary__counts">
          {counts.map(({ filter, value, label, tone }) => (
            <button
              key={filter}
              type="button"
              className={`rm-count ${value > 0 ? tone : ''}`}
              aria-pressed={activeFilter === filter}
              aria-label={`${label} ${value}개 — 할 일 목록에서 보기`}
              onClick={() => onFilter(filter)}
            >
              <span className="rm-count__value">{value}</span>
              <span className="rm-count__label">{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="rm-card rm-week">
        <h2 className="rm-week__title">이번 주 할 일</h2>
        {thisWeek.length === 0 && next.length === 0 ? (
          <p className="rm-week__empty">이번 주와 다음 주에 할 일이 없어요</p>
        ) : (
          <>
            {thisWeek.length === 0 ? (
              <p className="rm-muted">앞으로 7일 안에 마감되는 일은 없어요.</p>
            ) : (
              <WeekList entries={thisWeek} today={today} onOpenItem={onOpenItem} />
            )}
            {next.length > 0 && (
              <div className="rm-week__next">
                <h3 className="rm-week__subtitle">다음 주 할 일</h3>
                <WeekList entries={next} today={today} onOpenItem={onOpenItem} muted />
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}

function WeekList({
  entries,
  today,
  muted = false,
  onOpenItem,
}: {
  entries: readonly DeadlineEntry[]
  today: string
  muted?: boolean
  onOpenItem: (itemId: string) => void
}) {
  return (
    <ul className={`rm-week__list ${muted ? 'rm-week__list--muted' : ''}`}>
      {entries.map(({ item, deadline, daysLeft }) => (
        <li key={item.id}>
          <button type="button" className="rm-week__item" aria-haspopup="dialog" onClick={() => onOpenItem(item.id)}>
            <span className={`rm-dday ${muted ? '' : 'rm-dday--soon'}`}>{formatDday(daysLeft)}</span>
            <span className="rm-week__name">{item.title}</span>
            <span className="rm-week__date">{formatShortDate(deadline.date, today)}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
