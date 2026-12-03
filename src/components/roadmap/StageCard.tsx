import { Check } from 'lucide-react'
import type { RoadmapItem, Stage } from '@/lib/roadmap/data/types'
import { getCheckedItems, getItemStatus, type ItemStatus, type RoadmapProgress } from '@/lib/roadmap/logic/progress'
import { STAGE_FILTERS, type StageFilter } from '@/lib/roadmap/logic/stageView'
import type { ProgressRate } from '@/lib/roadmap/logic/stats'
import type { ItemDeadline } from './hooks/useRoadmapView'
import { RoadmapItemRow } from './RoadmapItemRow'
import { AnimatedFill } from './ProgressBar'

/**
 * 왼쪽 단계 목록에서 고른 단계의 할 일 카드 (탭 패널, 2026-11-30).
 * 머리: '2단계 · 임대차 정리' · 2/5 · 진행률 막대, 그 아래 [전체] [미완료] [이번 주] 필터.
 */
export function StageCard({
  id,
  stage,
  rate,
  complete,
  items,
  filter,
  counts,
  progress,
  deadlines,
  overdueIds,
  dueSoonIds,
  today,
  onFilter,
  onOpenItem,
  onChangeStatus,
}: {
  id: string
  stage: Stage
  rate: ProgressRate | undefined
  complete: boolean
  /** 필터에 맞는 항목 */
  items: readonly RoadmapItem[]
  filter: StageFilter
  counts: Record<StageFilter, number>
  progress: RoadmapProgress
  deadlines: ReadonlyMap<string, ItemDeadline>
  overdueIds: ReadonlySet<string>
  dueSoonIds: ReadonlySet<string>
  today: string
  onFilter: (filter: StageFilter) => void
  onOpenItem: (itemId: string) => void
  onChangeStatus: (item: RoadmapItem, status: ItemStatus) => void
}) {
  return (
    <section
      id={id}
      role="tabpanel"
      aria-labelledby={`rm-stage-tab-${stage.id}`}
      className="rm-card rm-stage-card motion-fade-in"
    >
      <header className="rm-stage-card__head">
        <div className="rm-stage-card__title-row">
          <h2 className="rm-stage-card__title">
            {stage.order}단계 · {stage.title}
          </h2>
          {rate && (
            <span className="rm-stage-card__count">
              {rate.done}/{rate.total}
            </span>
          )}
          {complete && (
            <span className="rm-stage-card__done">
              <Check size={14} strokeWidth={2.5} aria-hidden="true" />
              완료
            </span>
          )}
          {rate && (
            <span
              className="rm-bar rm-bar--small rm-stage-card__bar"
              role="progressbar"
              aria-label={`${stage.title} 진행률 ${rate.done}/${rate.total}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={rate.percent}
            >
              <AnimatedFill percent={rate.percent} countKey={`roadmap.stage.${stage.id}`} />
            </span>
          )}
        </div>
        <div className="rm-filter" role="group" aria-label="할 일 보기">
          {STAGE_FILTERS.map(({ id: filterId, label }) => (
            <button
              key={filterId}
              type="button"
              className="rm-filter__button"
              aria-pressed={filter === filterId}
              onClick={() => onFilter(filterId)}
            >
              {label}
              <span className="rm-filter__count">{counts[filterId]}</span>
            </button>
          ))}
        </div>
      </header>

      {items.length === 0 ? (
        <p className="rm-stage-card__empty" role="status">
          해당하는 할 일이 없어요
        </p>
      ) : (
        <ul className="rm-stage__items">
          {items.map((item) => (
            <RoadmapItemRow
              key={item.id}
              item={item}
              deadline={deadlines.get(item.id)}
              status={getItemStatus(progress, item.id)}
              overdue={overdueIds.has(item.id)}
              dueSoon={dueSoonIds.has(item.id)}
              today={today}
              checkedCount={item.detail.checklist.filter((t) => getCheckedItems(progress, item.id).includes(t)).length}
              onOpen={() => onOpenItem(item.id)}
              onChangeStatus={(status) => onChangeStatus(item, status)}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
