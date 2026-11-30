import type { RoadmapItem } from '../data/types'
import type { RoadmapItemId } from '../data/itemIds'
import { getItemStatus, type RoadmapProgress } from './progress'
import { overdueLevel } from './stats'

/**
 * 로드맵 위쪽 '주요 일정' 타임라인 (순수 함수, 2026-11-30).
 * 오늘 · 큰 고비가 되는 할 일 몇 개 · 폐업일을 날짜 순으로 한 줄에 놓는다.
 * 진단에 따라 숨겨진 항목(직원 없음 → 해고 예고 없음 등)과 '해당 없음'으로 표시한 항목은 뺀다.
 */

/** 타임라인에 올릴 할 일과 짧은 이름 (이 순서는 날짜가 같을 때만 쓰인다) */
export const TIMELINE_MILESTONES: readonly { itemId: RoadmapItemId; label: string }[] = [
  { itemId: 'staff.dismissal-notice', label: '해고 예고' },
  { itemId: 'demolition.proceed', label: '철거 진행' },
  { itemId: 'tax.vat-final', label: '부가세 신고' },
  { itemId: 'tax.income-tax', label: '종합소득세' },
  { itemId: 'tax.corporate', label: '법인세' },
]

export type TimelinePointKind = 'today' | 'closure' | 'item'

export interface TimelinePoint {
  key: string
  kind: TimelinePointKind
  label: string
  /** YYYY-MM-DD */
  date: string
  /** kind 'item'일 때 */
  itemId?: string
  /** 꼭 지켜야 하는 기한 ('마감' 표시) */
  required: boolean
  /** done: 완료 / overdue: 끝나지 않았는데 날짜가 지남 / upcoming: 앞으로 */
  state: 'done' | 'overdue' | 'upcoming'
}

export function buildTimeline(
  items: readonly RoadmapItem[],
  deadlines: ReadonlyMap<string, { deadline: { date: string } }>,
  progress: RoadmapProgress,
  closureDate: string,
  today: string,
): TimelinePoint[] {
  const byId = new Map(items.map((item) => [item.id, item]))
  const milestones: TimelinePoint[] = TIMELINE_MILESTONES.flatMap(({ itemId, label }) => {
    const item = byId.get(itemId)
    const date = deadlines.get(itemId)?.deadline.date
    if (!item || !date) return []
    const status = getItemStatus(progress, itemId)
    if (status === 'skipped') return []
    const state = status === 'done' ? 'done' : date < today ? 'overdue' : 'upcoming'
    return [{ key: itemId, kind: 'item' as const, label, date, itemId, required: overdueLevel(item) === 'required', state }]
  })
  const closure: TimelinePoint = {
    key: 'closure',
    kind: 'closure',
    label: '폐업일',
    date: closureDate,
    required: false,
    state: closureDate < today ? 'done' : 'upcoming',
  }
  const now: TimelinePoint = { key: 'today', kind: 'today', label: '오늘', date: today, required: false, state: 'upcoming' }
  // 날짜 순. 같은 날이면 오늘을 앞에, 그다음 원래 순서 (sort는 안정 정렬)
  return [now, ...milestones, closure].sort(
    (a, b) => a.date.localeCompare(b.date) || Number(b.kind === 'today') - Number(a.kind === 'today'),
  )
}
