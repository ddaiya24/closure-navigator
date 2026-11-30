import { calculateDeadline, daysBetween, type DeadlineResult } from '@/lib/shared/deadline'
import type { Diagnosis } from '@/lib/shared/diagnosis'
import type { RoadmapItem, StageId } from '../data/types'
import type { RoadmapStageGroup } from './buildRoadmap'
import { getItemStatus, isFinished, type RoadmapProgress } from './progress'

/**
 * 진행률과 마감 관련 계산 (순수 함수).
 * 마감일은 반드시 공용 calculateDeadline으로 계산한다.
 */

export interface ProgressRate {
  /** 완료한 항목 수 */
  done: number
  /** 분모: 전체 항목 중 '해당 없음'(skipped)을 뺀 수 */
  total: number
  /** 0~100 정수. 할 일이 하나도 없으면(total 0) 100 */
  percent: number
}

export interface StageProgress extends ProgressRate {
  stageId: StageId
}

export interface DeadlineEntry {
  item: RoadmapItem
  deadline: DeadlineResult
  /** 오늘부터 마감일까지 남은 일수 (지났으면 음수) */
  daysLeft: number
}

/** 이번 주 할 일의 범위: 오늘(0일)부터 7일 뒤까지 */
export const THIS_WEEK_DAYS = 7

function rate(items: readonly RoadmapItem[], progress: RoadmapProgress): ProgressRate {
  let done = 0
  let total = 0
  for (const item of items) {
    const status = getItemStatus(progress, item.id)
    if (status === 'skipped') continue
    total++
    if (status === 'done') done++
  }
  return { done, total, percent: total === 0 ? 100 : Math.round((done / total) * 100) }
}

/** 단계별 진행률 (skipped는 분모에서 제외) */
export function calculateStageProgress(groups: readonly RoadmapStageGroup[], progress: RoadmapProgress): StageProgress[] {
  return groups.map((group) => ({ stageId: group.stage.id, ...rate(group.items, progress) }))
}

/** 전체 진행률 (skipped는 분모에서 제외) */
export function calculateOverallProgress(groups: readonly RoadmapStageGroup[], progress: RoadmapProgress): ProgressRate {
  return rate(
    groups.flatMap((group) => group.items),
    progress,
  )
}

/** 끝나지 않은 항목의 마감일 목록 (마감일이 없거나 계산할 수 없는 항목은 뺀다) */
function openDeadlines(
  groups: readonly RoadmapStageGroup[],
  progress: RoadmapProgress,
  diagnosis: Diagnosis,
  holidays: ReadonlySet<string>,
  today: string,
): DeadlineEntry[] {
  const entries: DeadlineEntry[] = []
  for (const item of groups.flatMap((group) => group.items)) {
    if (!item.deadlineRule || isFinished(getItemStatus(progress, item.id))) continue
    const deadline = calculateDeadline(item.deadlineRule, diagnosis, holidays)
    if (deadline) entries.push({ item, deadline, daysLeft: daysBetween(today, deadline.date) })
  }
  return entries.sort((a, b) => a.daysLeft - b.daysLeft)
}

/** 이번 주 할 일: 끝나지 않은 항목 중 마감일이 오늘부터 7일 이내 (마감일 순) */
export function findThisWeekItems(
  groups: readonly RoadmapStageGroup[],
  progress: RoadmapProgress,
  diagnosis: Diagnosis,
  holidays: ReadonlySet<string>,
  today: string,
): DeadlineEntry[] {
  return openDeadlines(groups, progress, diagnosis, holidays, today).filter(
    (entry) => entry.daysLeft >= 0 && entry.daysLeft <= THIS_WEEK_DAYS,
  )
}

/** 다음 주 할 일: 끝나지 않은 항목 중 마감일이 8~14일 뒤 (마감일 순, 2026-11-30 이번 주 할 일 카드 아래에 연하게) */
export function findNextWeekItems(
  groups: readonly RoadmapStageGroup[],
  progress: RoadmapProgress,
  diagnosis: Diagnosis,
  holidays: ReadonlySet<string>,
  today: string,
): DeadlineEntry[] {
  return openDeadlines(groups, progress, diagnosis, holidays, today).filter(
    (entry) => entry.daysLeft > THIS_WEEK_DAYS && entry.daysLeft <= THIS_WEEK_DAYS * 2,
  )
}

/**
 * 일정 변경으로 새로 마감이 지난 항목: 바꾸기 전 진단으로는 마감 전이었는데,
 * 바꾼 뒤 진단으로는 마감이 지난 항목 (바꾼 뒤 기준, 오래 지난 순).
 * 원래부터 지나 있던 항목은 넣지 않는다.
 */
export function findNewlyOverdue(
  groups: readonly RoadmapStageGroup[],
  progress: RoadmapProgress,
  previous: Diagnosis,
  next: Diagnosis,
  holidays: ReadonlySet<string>,
  today: string,
): DeadlineEntry[] {
  const before = new Set(findOverdueItems(groups, progress, previous, holidays, today).map((entry) => entry.item.id))
  return findOverdueItems(groups, progress, next, holidays, today).filter((entry) => !before.has(entry.item.id))
}

/**
 * 마감 지남: 마감일이 오늘보다 앞인데 완료하지 않은 항목 (오래 지난 순).
 * '해당 없음'(skipped)으로 표시한 항목은 할 필요가 없으므로 넣지 않는다.
 */
export function findOverdueItems(
  groups: readonly RoadmapStageGroup[],
  progress: RoadmapProgress,
  diagnosis: Diagnosis,
  holidays: ReadonlySet<string>,
  today: string,
): DeadlineEntry[] {
  return openDeadlines(groups, progress, diagnosis, holidays, today).filter((entry) => entry.daysLeft < 0)
}

/**
 * 마감 지남의 무게.
 * - required: 법정 신고·지급 기한이나 계약서상 통보 기한처럼 꼭 지켜야 하는 기한 → 빨간색 '마감 지남'
 * - recommended: 여유 있게 하라고 정한 권장 시점 → 주황색 '권장 시점 지남' (지나도 할 수는 있다)
 */
export type OverdueLevel = 'required' | 'recommended'

export function overdueLevel(item: RoadmapItem): OverdueLevel {
  return item.deadlineRule?.recommended ? 'recommended' : 'required'
}

/** 마감 지난 항목 수를 무게별로 센다 */
export function countOverdueByLevel(entries: readonly DeadlineEntry[]): Record<OverdueLevel, number> {
  const counts: Record<OverdueLevel, number> = { required: 0, recommended: 0 }
  for (const entry of entries) counts[overdueLevel(entry.item)]++
  return counts
}
