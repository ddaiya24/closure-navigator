import type { RoadmapItem, Stage } from '@/lib/roadmap/data/types'
import type { ItemDeadline } from './hooks/useRoadmapView'
import { getCheckedItems, getItemStatus, type ItemStatus, type RoadmapProgress } from '@/lib/roadmap/logic/progress'
import type { ProgressRate } from '@/lib/roadmap/logic/stats'
import { ProgressBar } from './ProgressBar'
import { RoadmapItemRow } from './RoadmapItemRow'

interface StageSectionProps {
  stage: Stage
  items: readonly RoadmapItem[]
  rate: ProgressRate | undefined
  progress: RoadmapProgress
  deadlines: ReadonlyMap<string, ItemDeadline>
  overdueIds: ReadonlySet<string>
  dueSoonIds: ReadonlySet<string>
  today: string
  onOpenItem: (itemId: string) => void
  onChangeStatus: (item: RoadmapItem, status: ItemStatus) => void
}

export function StageSection({
  stage,
  items,
  rate,
  progress,
  deadlines,
  overdueIds,
  dueSoonIds,
  today,
  onOpenItem,
  onChangeStatus,
}: StageSectionProps) {
  const headingId = `rm-stage-${stage.id}`
  return (
    <section className="rm-card rm-stage" aria-labelledby={headingId}>
      <header className="rm-stage__head">
        <h2 id={headingId} className="rm-stage__title">
          <span className="rm-stage__order">{stage.order}단계</span>
          {stage.title}
        </h2>
        {rate && (
          <div className="rm-stage__rate">
            <span className="rm-muted">
              {rate.done}/{rate.total} · {rate.percent}%
            </span>
            <ProgressBar percent={rate.percent} label={`${stage.title} 진행률`} />
          </div>
        )}
      </header>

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
    </section>
  )
}
