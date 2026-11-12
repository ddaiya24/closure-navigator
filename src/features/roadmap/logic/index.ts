/**
 * 로드맵 계산 로직 (순수 함수만 둔다. UI·React 의존 금지).
 * 각 함수에는 같은 폴더에 *.test.ts 테스트를 붙인다.
 */
export { buildRoadmap, type RoadmapStageGroup } from './buildRoadmap'
export { checkDependencies, type DependencyCheck } from './dependencies'
export {
  ITEM_STATUSES,
  ITEM_STATUS_LABELS,
  getCheckedItems,
  getItemStatus,
  isFinished,
  sanitizeProgress,
  setItemStatus,
  toggleChecklistItem,
  type ItemProgress,
  type ItemStatus,
  type RoadmapProgress,
} from './progress'
export {
  THIS_WEEK_DAYS,
  calculateOverallProgress,
  calculateStageProgress,
  findNewlyOverdue,
  findOverdueItems,
  findThisWeekItems,
  type DeadlineEntry,
  type ProgressRate,
  type StageProgress,
} from './stats'
