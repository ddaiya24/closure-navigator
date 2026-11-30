import { useMemo } from 'react'
import { calculateDeadline, daysBetween, getHolidays, todayString, type DeadlineResult } from '@/lib/shared/deadline'
import type { Diagnosis } from '@/lib/shared/diagnosis'
import { ROADMAP_ITEMS } from '@/lib/roadmap/data/items'
import type { RoadmapItem, StageId } from '@/lib/roadmap/data/types'
import { buildRoadmap } from '@/lib/roadmap/logic/buildRoadmap'
import { attachRelatedLinks, type RelatedLinks } from '@/lib/roadmap/logic/relatedLinks'
import type { RoadmapProgress } from '@/lib/roadmap/logic/progress'
import {
  calculateOverallProgress,
  calculateStageProgress,
  findNextWeekItems,
  findOverdueItems,
  findThisWeekItems,
  type StageProgress,
} from '@/lib/roadmap/logic/stats'
import { findUrgentItems, splitOverdueIds } from '@/lib/roadmap/logic/stageView'

const NO_EXTRA_ITEMS: readonly RoadmapItem[] = []
const NO_RELATED_LINKS: RelatedLinks = {}

export interface ItemDeadline {
  deadline: DeadlineResult
  daysLeft: number
}

/**
 * 진단 정보와 진행 상태로 화면에 필요한 값을 모은다.
 * 계산은 모두 lib/roadmap·lib/shared/deadline의 함수에 맡기고, 여기서는 연결만 한다.
 */
export function useRoadmapView(
  diagnosis: Diagnosis,
  progress: RoadmapProgress,
  /** 다른 기능이 끼워 넣는 항목 (바뀔 때만 새 배열을 넘겨야 다시 계산하지 않는다) */
  extraItems: readonly RoadmapItem[] = NO_EXTRA_ITEMS,
  /** 다른 기능이 항목 상세에 덧붙이는 링크 (바뀔 때만 새 객체를 넘긴다) */
  relatedLinks: RelatedLinks = NO_RELATED_LINKS,
) {
  const today = todayString()
  const holidays = getHolidays()

  const groups = useMemo(
    () => attachRelatedLinks(buildRoadmap(diagnosis, ROADMAP_ITEMS, extraItems), relatedLinks),
    [diagnosis, extraItems, relatedLinks],
  )
  const items = useMemo(() => groups.flatMap((group) => group.items), [groups])

  /** 항목별 마감일 (마감일이 없거나 계산할 수 없으면 없음) */
  const deadlines = useMemo(() => {
    const map = new Map<string, ItemDeadline>()
    for (const item of items) {
      if (!item.deadlineRule) continue
      const deadline = calculateDeadline(item.deadlineRule, diagnosis, holidays)
      if (deadline) map.set(item.id, { deadline, daysLeft: daysBetween(today, deadline.date) })
    }
    return map
  }, [items, diagnosis, holidays, today])

  const stats = useMemo(() => {
    const stageProgress = new Map<StageId, StageProgress>(
      calculateStageProgress(groups, progress).map((rate) => [rate.stageId, rate]),
    )
    const thisWeek = findThisWeekItems(groups, progress, diagnosis, holidays, today)
    const overdue = findOverdueItems(groups, progress, diagnosis, holidays, today)
    // 마감 임박: 이번 주 할 일 중 꼭 지켜야 하는 기한 (권장 시점 제외, 2026-11-30)
    const urgent = findUrgentItems(thisWeek)
    const overdueSplit = splitOverdueIds(overdue)
    return {
      stageProgress,
      overall: calculateOverallProgress(groups, progress),
      thisWeek,
      urgent,
      urgentIds: new Set<string>(urgent.map((entry) => entry.item.id)),
      /** 다음 주(8~14일 뒤) 할 일 */
      nextWeek: findNextWeekItems(groups, progress, diagnosis, holidays, today),
      /** 마감 지남(꼭 지켜야 하는 기한) / 권장 시점 지남 항목 ID */
      overdueRequiredIds: overdueSplit.overdue,
      lateIds: overdueSplit.late,
      overdue,
      overdueIds: new Set<string>(overdue.map((entry) => entry.item.id)),
      dueSoonIds: new Set<string>(thisWeek.map((entry) => entry.item.id)),
    }
  }, [groups, progress, diagnosis, holidays, today])

  return { today, groups, items, deadlines, ...stats }
}
