import type { RoadmapItem, StageId } from '../data/types'
import type { RoadmapStageGroup } from './buildRoadmap'
import { getItemStatus, isFinished, type RoadmapProgress } from './progress'
import { overdueLevel, type DeadlineEntry } from './stats'

/**
 * 로드맵 화면을 짧게 보여 주는 규칙 (순수 함수, 2026-11-30): 단계 접기와 할 일 필터.
 * 진행 상태 값·저장 형식은 읽기만 한다.
 */

/* ───────── 단계 접기 ───────── */

/** 사용자가 직접 펼치거나 접은 단계 (단계 ID → 펼침 여부). 기록이 없으면 기본 규칙을 따른다 */
export type StageOpenOverrides = Readonly<Partial<Record<StageId, boolean>>>

/** 끝나지 않은 항목이 있는 가장 앞 단계 = 현재 단계. 모두 끝났으면 null */
export function findCurrentStageId(groups: readonly RoadmapStageGroup[], progress: RoadmapProgress): StageId | null {
  const current = groups.find((group) => group.items.some((item) => !isFinished(getItemStatus(progress, item.id))))
  return current?.stage.id ?? null
}

/** 모든 항목이 완료·해당 없음인 단계 (항목이 없는 단계는 아님) */
export function isStageComplete(items: readonly RoadmapItem[], progress: RoadmapProgress): boolean {
  return items.length > 0 && items.every((item) => isFinished(getItemStatus(progress, item.id)))
}

/** 펼쳐 보일지: 사용자가 정한 값이 있으면 그 값, 없으면 현재 단계만 펼침 */
export function isStageOpen(stageId: StageId, currentStageId: StageId | null, overrides: StageOpenOverrides): boolean {
  return overrides[stageId] ?? stageId === currentStageId
}

/** 한 단계를 펼치거나 접은 새 기록 (원래 기록은 바꾸지 않는다) */
export function setStageOpen(overrides: StageOpenOverrides, stageId: StageId, open: boolean): StageOpenOverrides {
  return { ...overrides, [stageId]: open }
}

/**
 * 접힌 줄에 보여 줄 가장 가까운 마감: 끝나지 않은 항목 중 오늘 이후(D-day 포함) 마감이 가장 이른 것.
 * 마감이 지난 항목은 줄의 '마감 지남' 표시가 따로 알리므로 여기서는 뺀다. 없으면 null.
 */
export function findNearestDeadline<T extends { daysLeft: number }>(
  items: readonly RoadmapItem[],
  progress: RoadmapProgress,
  deadlines: ReadonlyMap<string, T>,
): T | null {
  let nearest: T | null = null
  for (const item of items) {
    if (isFinished(getItemStatus(progress, item.id))) continue
    const entry = deadlines.get(item.id)
    if (entry && entry.daysLeft >= 0 && (!nearest || entry.daysLeft < nearest.daysLeft)) nearest = entry
  }
  return nearest
}

/* ───────── 할 일 필터 ───────── */

/**
 * - all: 전체
 * - open: 미완료 (완료·해당 없음이 아닌 것, 진행 중 포함)
 * - week: 이번 주 = 끝나지 않았고 마감이 오늘부터 7일 이내 (요약 카드 '이번 주 할 일'과 같은 findThisWeekItems 결과)
 * - urgent: 마감 임박 = 이번 주 중 꼭 지켜야 하는(법정·계약) 기한만 (권장 시점 제외, 요약 카드 '마감 임박'과 같은 값)
 * - overdue: 마감 지남 = 꼭 지켜야 하는 기한이 지난 항목 (요약 카드 '마감 지남')
 * - late: 권장 시점 지남 (요약 카드 '권장 시점 지남')
 */
export type ItemFilter = 'all' | 'open' | 'week' | 'urgent' | 'overdue' | 'late'

export const ITEM_FILTERS: readonly { id: ItemFilter; label: string; /** 항목이 있거나 켜져 있을 때만 필터 줄에 보임 */ optional?: true }[] = [
  { id: 'all', label: '전체' },
  { id: 'open', label: '미완료' },
  { id: 'week', label: '이번 주' },
  { id: 'urgent', label: '마감 임박' },
  { id: 'overdue', label: '마감 지남', optional: true },
  { id: 'late', label: '권장 시점 지남', optional: true },
]

/** 필터별 항목 ID (요약 카드와 같은 계산 결과에서 만든다) */
export interface FilterIds {
  week: ReadonlySet<string>
  urgent: ReadonlySet<string>
  overdue: ReadonlySet<string>
  late: ReadonlySet<string>
}

/** 마감 임박: 이번 주 할 일 중 꼭 지켜야 하는 기한 (권장 시점 제외) */
export function findUrgentItems(thisWeek: readonly DeadlineEntry[]): DeadlineEntry[] {
  return thisWeek.filter((entry) => overdueLevel(entry.item) === 'required')
}

/** 마감 지난 항목을 '마감 지남'(필수)·'권장 시점 지남'으로 나눈 ID (요약 카드 countOverdueByLevel과 같은 기준) */
export function splitOverdueIds(overdue: readonly DeadlineEntry[]): { overdue: Set<string>; late: Set<string> } {
  const result = { overdue: new Set<string>(), late: new Set<string>() }
  for (const entry of overdue) (overdueLevel(entry.item) === 'required' ? result.overdue : result.late).add(entry.item.id)
  return result
}

/** 필터에 맞는 항목인지 */
export function matchesFilter(filter: ItemFilter, item: RoadmapItem, progress: RoadmapProgress, ids: FilterIds): boolean {
  switch (filter) {
    case 'all':
      return true
    case 'open':
      return !isFinished(getItemStatus(progress, item.id))
    default:
      return ids[filter].has(item.id)
  }
}

export interface FilteredStage {
  group: RoadmapStageGroup
  /** 필터에 맞는 항목 (단계 안 원래 순서) */
  items: RoadmapItem[]
}

/** 필터에 맞는 항목이 있는 단계만, 맞는 항목만 남긴다 (단계 순서·항목 순서 유지) */
export function filterStages(
  groups: readonly RoadmapStageGroup[],
  filter: ItemFilter,
  progress: RoadmapProgress,
  ids: FilterIds,
): FilteredStage[] {
  return groups.flatMap((group) => {
    const items = group.items.filter((item) => matchesFilter(filter, item, progress, ids))
    return items.length > 0 ? [{ group, items }] : []
  })
}

/** 필터 탭 옆 개수 */
export function countByFilter(
  groups: readonly RoadmapStageGroup[],
  progress: RoadmapProgress,
  ids: FilterIds,
): Record<ItemFilter, number> {
  const items = groups.flatMap((group) => group.items)
  const count = (filter: ItemFilter) => items.filter((item) => matchesFilter(filter, item, progress, ids)).length
  return {
    all: items.length,
    open: count('open'),
    week: count('week'),
    urgent: count('urgent'),
    overdue: count('overdue'),
    late: count('late'),
  }
}

/** 필터 줄에 보일 필터: 기본 넷 + (항목이 있거나 켜져 있는) 마감 지남·권장 시점 지남 */
export function visibleFilters(counts: Record<ItemFilter, number>, active: ItemFilter) {
  return ITEM_FILTERS.filter((filter) => !filter.optional || counts[filter.id] > 0 || filter.id === active)
}
