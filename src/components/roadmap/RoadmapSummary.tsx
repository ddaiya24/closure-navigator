import { formatDday, formatShortDate } from '@/lib/roadmap/logic/format'
import type { DeadlineEntry, OverdueLevel, ProgressRate } from '@/lib/roadmap/logic/stats'
import { ClosureDateEditor } from './ClosureDateEditor'
import { ProgressBar } from './ProgressBar'

interface RoadmapSummaryProps {
  closureDate: string
  overall: ProgressRate
  thisWeek: readonly DeadlineEntry[]
  /** 마감 임박: 이번 주 할 일 중 꼭 지켜야 하는 기한 (필터 '마감 임박'과 같은 값) */
  urgentCount: number
  /** 마감 지난 항목 수 (꼭 지켜야 하는 기한 / 권장 시점) */
  overdueCounts: Record<OverdueLevel, number>
  today: string
  onChangeClosureDate: (date: string) => void
  /** '이번 주 할 일'을 누르면 그 항목이 있는 단계를 펼치고 그 줄로 스크롤 */
  onRevealItem: (itemId: string) => void
}

export function RoadmapSummary({
  closureDate,
  overall,
  thisWeek,
  urgentCount,
  overdueCounts,
  today,
  onChangeClosureDate,
  onRevealItem,
}: RoadmapSummaryProps) {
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

        <div className="rm-summary__counts">
          {/* 2026-11-30: 권장 시점을 빼고 꼭 지켜야 하는 기한만 센다 (전에는 이번 주 할 일 전체 수) */}
          <div className={`rm-count ${urgentCount > 0 ? 'rm-count--warn' : ''}`}>
            <span className="rm-count__value">{urgentCount}</span>
            <span className="rm-count__label">마감 임박 (D-7 이내)</span>
          </div>
          <div className={`rm-count ${overdueCounts.required > 0 ? 'rm-count--danger' : ''}`}>
            <span className="rm-count__value">{overdueCounts.required}</span>
            <span className="rm-count__label">마감 지남</span>
          </div>
          <div className={`rm-count ${overdueCounts.recommended > 0 ? 'rm-count--late' : ''}`}>
            <span className="rm-count__value">{overdueCounts.recommended}</span>
            <span className="rm-count__label">권장 시점 지남</span>
          </div>
        </div>
      </div>

      <div className="rm-card rm-week">
        <h2 className="rm-week__title">이번 주 할 일</h2>
        {thisWeek.length === 0 ? (
          <p className="rm-muted">앞으로 7일 안에 마감되는 일이 없어요.</p>
        ) : (
          <ul className="rm-week__list">
            {thisWeek.map(({ item, deadline, daysLeft }) => (
              <li key={item.id}>
                <a className="rm-week__item" href={`#rm-item-${item.id}`} onClick={() => onRevealItem(item.id)}>
                  <span className="rm-dday rm-dday--soon">{formatDday(daysLeft)}</span>
                  <span className="rm-week__name">{item.title}</span>
                  <span className="rm-week__date">{formatShortDate(deadline.date, today)}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
