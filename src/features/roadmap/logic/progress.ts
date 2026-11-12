/**
 * 로드맵 진행 상태 (순수 함수).
 */

/** 항목 상태: 할 일 / 진행 중 / 완료 / 건너뜀 */
export type ItemStatus = 'todo' | 'inProgress' | 'done' | 'skipped'

/** 항목 ID → 상태. 기록이 없는 항목은 'todo'로 본다 */
export type RoadmapProgress = Readonly<Record<string, ItemStatus>>

/** 끝난 것으로 보는 상태 (의존 관계 검사에서 막지 않는다) */
export function isFinished(status: ItemStatus): boolean {
  return status === 'done' || status === 'skipped'
}

export function getItemStatus(progress: RoadmapProgress, itemId: string): ItemStatus {
  return progress[itemId] ?? 'todo'
}

/**
 * 항목 상태를 바꾼 새 진행 상태를 돌려준다.
 * 의존 관계는 보지 않는다. 선행 항목이 남아 있어도 사용자가 확인하면 완료 처리할 수 있어야 하기 때문이다.
 * (경고는 checkDependencies로 미리 보여준다)
 */
export function setItemStatus(progress: RoadmapProgress, itemId: string, status: ItemStatus): RoadmapProgress {
  return { ...progress, [itemId]: status }
}
