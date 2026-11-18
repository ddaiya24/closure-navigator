import type { RoadmapItem } from '@/lib/roadmap/data/types'
import type { ItemDeadline } from './hooks/useRoadmapView'
import { formatDday, formatShortDate } from '@/lib/roadmap/logic/format'
import type { ItemStatus } from '@/lib/roadmap/logic/progress'
import { overdueLevel } from '@/lib/roadmap/logic/stats'
import { StatusSelect } from './StatusSelect'

interface RoadmapItemRowProps {
  item: RoadmapItem
  deadline: ItemDeadline | undefined
  status: ItemStatus
  /** 마감이 지났는데 끝나지 않음 (findOverdueItems 결과) */
  overdue: boolean
  /** 마감 임박: D-7 이내 (findThisWeekItems 결과) */
  dueSoon: boolean
  /** 오늘 (YYYY-MM-DD) — 올해가 아닌 날짜에 연도를 붙이는 데 쓴다 */
  today: string
  /** 체크한 준비물 수 / 전체 준비물 수 */
  checkedCount: number
  onOpen: () => void
  onChangeStatus: (status: ItemStatus) => void
}

export function RoadmapItemRow({
  item,
  deadline,
  status,
  overdue,
  dueSoon,
  today,
  checkedCount,
  onOpen,
  onChangeStatus,
}: RoadmapItemRowProps) {
  // 권장 시점이 지난 것은 주황색, 꼭 지켜야 하는 기한이 지난 것은 빨간색
  const level = overdue ? overdueLevel(item) : null
  const ddayClass = level === 'required' ? 'rm-dday--overdue' : level === 'recommended' ? 'rm-dday--late' : dueSoon ? 'rm-dday--soon' : ''
  const itemClass = level === 'required' ? 'rm-item--overdue' : level === 'recommended' ? 'rm-item--late' : ''
  const checklistTotal = item.detail.checklist.length

  return (
    <li id={`rm-item-${item.id}`} className={`rm-item rm-item--${status} ${itemClass}`}>
      <button type="button" className="rm-item__body" onClick={onOpen} aria-haspopup="dialog">
        <span className="rm-item__title">{item.title}</span>
        <span className="rm-item__summary">{item.summary}</span>
        <span className="rm-item__more">
          자세히 보기
          {checklistTotal > 0 && (
            <span className="rm-item__checks">
              준비물 {checkedCount}/{checklistTotal}
            </span>
          )}
        </span>
      </button>

      <div className="rm-item__meta">
        <div className="rm-item__deadline">
          {deadline ? (
            <>
              {item.deadlineRule?.recommended && <span className="rm-tag">권장</span>}
              <span className="rm-item__date">{formatShortDate(deadline.deadline.date, today)}</span>
              {status !== 'done' && status !== 'skipped' && (
                <span className={`rm-dday ${ddayClass}`}>{formatDday(deadline.daysLeft)}</span>
              )}
              {level === 'required' && <span className="rm-tag rm-tag--danger">마감 지남</span>}
              {level === 'recommended' && <span className="rm-tag rm-tag--late">권장 시점 지남</span>}
              {deadline.deadline.adjusted && (
                <span
                  className="rm-tag rm-tag--holiday"
                  title={`원래 마감일 ${formatShortDate(deadline.deadline.originalDate, today)}이 주말·공휴일이라 옮겼어요`}
                >
                  휴일 조정
                </span>
              )}
            </>
          ) : (
            <span className="rm-muted">기한 없음</span>
          )}
        </div>
        <StatusSelect
          id={`rm-status-${item.id}`}
          label={`${item.title} 진행 상태`}
          value={status}
          onChange={onChangeStatus}
        />
      </div>
    </li>
  )
}
