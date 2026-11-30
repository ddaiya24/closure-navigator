import type { RoadmapItem } from '@/lib/roadmap/data/types'
import type { ItemDeadline } from './hooks/useRoadmapView'
import { formatDday, formatShortDate } from '@/lib/roadmap/logic/format'
import type { ItemStatus } from '@/lib/roadmap/logic/progress'
import { overdueLevel } from '@/lib/roadmap/logic/stats'
import { StatusCheckbox } from './StatusCheckbox'
import { StatusMenu } from './StatusMenu'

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
  /** 상태 변경 요청 (완료로 바꿀 때 순서 경고는 requestStatus가 띄운다) */
  onChangeStatus: (status: ItemStatus) => void
}

/**
 * 할 일 한 줄: 왼쪽 원형 체크박스(완료/미완료) · 가운데 제목(누르면 상세) · 오른쪽 마감일과 '⋯'(진행 중·해당 없음).
 * 네 가지 상태를 모두 고르는 선택은 상세 패널에 있다 (2026-11-30, 줄의 상태 드롭다운을 체크박스와 메뉴로 바꿈).
 */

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
      <StatusCheckbox title={item.title} status={status} onChange={onChangeStatus} />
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
              {/* 할 일 줄은 날짜 + D-day 도장 + 상태 글자 하나만 (2026-11-26 unslop). 휴일로 옮긴 날짜 안내는 상세 패널에 */}
              {item.deadlineRule?.recommended && <span className="rm-item__kind">권장</span>}
              <span className="rm-item__date">{formatShortDate(deadline.deadline.date, today)}</span>
              {status !== 'done' && status !== 'skipped' && (
                <span className={`rm-dday ${ddayClass}`}>{formatDday(deadline.daysLeft)}</span>
              )}
              {level === 'required' && <span className="rm-item__state rm-item__state--danger">마감 지남</span>}
              {level === 'recommended' && <span className="rm-item__state rm-item__state--late">권장 시점 지남</span>}
            </>
          ) : (
            <span className="rm-muted">기한 없음</span>
          )}
        </div>
        <StatusMenu title={item.title} status={status} onChange={onChangeStatus} />
      </div>
    </li>
  )
}
