import type { RoadmapItem, StageId } from '../data/types'
import type { RoadmapStageGroup } from './buildRoadmap'
import { getItemStatus, isFinished, type RoadmapProgress } from './progress'
import { overdueLevel, type DeadlineEntry } from './stats'

/**
 * 로드맵 화면 구성 규칙 (순수 함수, 2026-11-30 단계 목록 + 선택한 단계 카드 디자인).
 * 진행 상태 값·저장 형식은 읽기만 한다.
 */

/* ───────── 단계 ───────── */

/** 끝나지 않은 항목이 있는 가장 앞 단계 = 현재 단계. 모두 끝났으면 null */
export function findCurrentStageId(groups: readonly RoadmapStageGroup[], progress: RoadmapProgress): StageId | null {
  const current = groups.find((group) => group.items.some((item) => !isFinished(getItemStatus(progress, item.id))))
  return current?.stage.id ?? null
}

/** 모든 항목이 완료·해당 없음인 단계 (항목이 없는 단계는 아님) */
export function isStageComplete(items: readonly RoadmapItem[], progress: RoadmapProgress): boolean {
  return items.length > 0 && items.every((item) => isFinished(getItemStatus(progress, item.id)))
}

/**
 * 오른쪽 카드에 보여 줄 단계: 사용자가 고른 단계(아직 로드맵에 있으면) → 현재 단계 → 첫 단계.
 * 진단이 바뀌어 고른 단계가 사라졌을 때도 빈 화면이 되지 않게 한다.
 */
export function resolveSelectedStageId(
  selected: StageId | null,
  groups: readonly RoadmapStageGroup[],
  currentStageId: StageId | null,
): StageId | null {
  if (selected && groups.some((group) => group.stage.id === selected)) return selected
  return currentStageId ?? groups[0]?.stage.id ?? null
}

/* ───────── 다음 할 일 ───────── */

export interface NextItem {
  item: RoadmapItem
  /** 남은 일수 (마감일이 없으면 null) */
  daysLeft: number | null
}

/**
 * '다음 할 일': 끝나지 않은 항목 중 마감이 가장 이른 것 (이미 지난 것 포함, 지난 것이 먼저).
 * 마감일이 있는 항목이 하나도 없으면 단계 순서상 첫 번째 끝나지 않은 항목. 모두 끝났으면 null.
 */
export function findNextItem(
  groups: readonly RoadmapStageGroup[],
  progress: RoadmapProgress,
  deadlines: ReadonlyMap<string, { daysLeft: number }>,
): NextItem | null {
  let next: NextItem | null = null
  let firstOpen: RoadmapItem | null = null
  for (const item of groups.flatMap((group) => group.items)) {
    if (isFinished(getItemStatus(progress, item.id))) continue
    firstOpen ??= item
    const daysLeft = deadlines.get(item.id)?.daysLeft
    if (daysLeft !== undefined && (next === null || daysLeft < (next.daysLeft as number))) next = { item, daysLeft }
  }
  return next ?? (firstOpen ? { item: firstOpen, daysLeft: null } : null)
}

/* ───────── 선택한 단계 카드의 필터 ───────── */

/**
 * - all: 그 단계의 모든 할 일
 * - open: 미완료 (완료·해당 없음이 아닌 것, 진행 중 포함)
 * - week: 이번 주 = 끝나지 않았고 마감이 오늘부터 7일 이내 (findThisWeekItems 결과)
 */
export type StageFilter = 'all' | 'open' | 'week'

export const STAGE_FILTERS: readonly { id: StageFilter; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'open', label: '미완료' },
  { id: 'week', label: '이번 주' },
]

export function matchesStageFilter(
  filter: StageFilter,
  item: RoadmapItem,
  progress: RoadmapProgress,
  thisWeekIds: ReadonlySet<string>,
): boolean {
  switch (filter) {
    case 'all':
      return true
    case 'open':
      return !isFinished(getItemStatus(progress, item.id))
    case 'week':
      return thisWeekIds.has(item.id)
  }
}

/** 필터 탭 옆 개수 */
export function countStageFilters(
  items: readonly RoadmapItem[],
  progress: RoadmapProgress,
  thisWeekIds: ReadonlySet<string>,
): Record<StageFilter, number> {
  const count = (filter: StageFilter) => items.filter((item) => matchesStageFilter(filter, item, progress, thisWeekIds)).length
  return { all: items.length, open: count('open'), week: count('week') }
}

/* ───────── 마감 임박 (대시보드 '나의 폐업 로드맵' 카드) ───────── */

/** 마감 임박: 이번 주 할 일 중 꼭 지켜야 하는 기한 (권장 시점 제외) */
export function findUrgentItems(thisWeek: readonly DeadlineEntry[]): DeadlineEntry[] {
  return thisWeek.filter((entry) => overdueLevel(entry.item) === 'required')
}
