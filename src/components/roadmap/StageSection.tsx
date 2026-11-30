import { Check, ChevronDown } from 'lucide-react'
import type { RoadmapItem, Stage } from '@/lib/roadmap/data/types'
import { formatDday, formatShortDate } from '@/lib/roadmap/logic/format'
import { getCheckedItems, getItemStatus, type ItemStatus, type RoadmapProgress } from '@/lib/roadmap/logic/progress'
import type { ProgressRate } from '@/lib/roadmap/logic/stats'
import type { ItemDeadline } from './hooks/useRoadmapView'
import { RoadmapItemRow } from './RoadmapItemRow'

interface StageSectionProps {
  stage: Stage
  /** 보여 줄 항목 (필터를 켜면 맞는 항목만) */
  items: readonly RoadmapItem[]
  rate: ProgressRate | undefined
  progress: RoadmapProgress
  deadlines: ReadonlyMap<string, ItemDeadline>
  overdueIds: ReadonlySet<string>
  dueSoonIds: ReadonlySet<string>
  today: string
  /** 펼쳐서 항목을 보여 줄지 */
  open: boolean
  /** 모든 항목이 완료·해당 없음 ('✓ 완료' 배지) */
  complete: boolean
  /** 접힌 줄에 보여 줄 가장 가까운 마감 (없으면 표시 안 함) */
  nearest: ItemDeadline | null
  /** 펼치기·접기. 없으면(필터 중) 머리를 버튼으로 만들지 않는다 */
  onToggle?: () => void
  onOpenItem: (itemId: string) => void
  onChangeStatus: (item: RoadmapItem, status: ItemStatus) => void
}

/**
 * 로드맵 한 단계 (2026-11-30 접기 추가).
 * 머리 한 줄: 단계 번호·이름·(완료 배지)·진행률 막대·"3/5"·가장 가까운 마감. 누르면 펼치고 접는다.
 */
export function StageSection({
  stage,
  items,
  rate,
  progress,
  deadlines,
  overdueIds,
  dueSoonIds,
  today,
  open,
  complete,
  nearest,
  onToggle,
  onOpenItem,
  onChangeStatus,
}: StageSectionProps) {
  const headingId = `rm-stage-${stage.id}`
  const listId = `rm-stage-items-${stage.id}`

  const head = (
    <>
      <span className="rm-stage__name">
        <span className="rm-stage__order">{stage.order}단계</span>
        <span className="rm-stage__title">{stage.title}</span>
        {complete && (
          <span className="rm-stage__done">
            <Check size={14} strokeWidth={2.5} aria-hidden="true" />
            완료
          </span>
        )}
      </span>
      {rate && (
        <span className="rm-stage__rate">
          {/* 막대는 장식: 같은 내용을 옆 글자 "3/5"가 알린다 */}
          <span className="rm-bar rm-bar--small" aria-hidden="true">
            <span className="rm-bar__fill" style={{ width: `${rate.percent}%` }} />
          </span>
          <span className="rm-stage__count">
            {rate.done}/{rate.total}
          </span>
        </span>
      )}
      {!complete && nearest && (
        <span className="rm-stage__next">
          <span className="rm-stage__next-label">가까운 마감</span> {formatShortDate(nearest.deadline.date, today)}{' '}
          <span className="rm-stage__next-dday">{formatDday(nearest.daysLeft)}</span>
        </span>
      )}
    </>
  )

  return (
    <section className={`rm-card rm-stage ${open ? '' : 'rm-stage--closed'}`} aria-labelledby={headingId}>
      <h2 id={headingId} className="rm-stage__heading">
        {onToggle ? (
          <button
            type="button"
            className="rm-stage__toggle"
            aria-expanded={open}
            aria-controls={listId}
            onClick={onToggle}
          >
            {head}
            <ChevronDown size={20} strokeWidth={2} aria-hidden="true" className="rm-stage__chevron" />
          </button>
        ) : (
          <span className="rm-stage__toggle rm-stage__toggle--static">{head}</span>
        )}
      </h2>

      {open && (
        <ul id={listId} className="rm-stage__items">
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
