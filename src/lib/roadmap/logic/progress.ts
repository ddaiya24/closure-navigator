/**
 * 로드맵 진행 상태 타입과 상태 변경 (순수 함수).
 * 저장은 store/progressStore.ts가, React 연결은 hooks/useRoadmapProgress.ts가 맡는다.
 */

/** 항목 상태 */
export type ItemStatus = 'todo' | 'doing' | 'done' | 'skipped'

export const ITEM_STATUS_LABELS: Record<ItemStatus, string> = {
  todo: '미완료',
  doing: '진행 중',
  done: '완료',
  skipped: '해당 없음',
}

export const ITEM_STATUSES = Object.keys(ITEM_STATUS_LABELS) as ItemStatus[]

export interface ItemProgress {
  status: ItemStatus
  /** 상태가 마지막으로 바뀐 날짜 (YYYY-MM-DD) */
  updatedAt: string
  /**
   * 체크한 준비물 (항목 detail.checklist의 문구).
   * 순서 번호 대신 문구로 저장해서, 체크리스트 순서가 바뀌어도 엉뚱한 항목이 체크되지 않는다.
   */
  checked: string[]
}

/** 항목 ID → 진행 상태. 기록이 없는 항목은 'todo'로 본다 */
export type RoadmapProgress = Readonly<Record<string, ItemProgress>>

/** 끝난 것으로 보는 상태 (의존 관계 검사에서 막지 않는다) */
export function isFinished(status: ItemStatus): boolean {
  return status === 'done' || status === 'skipped'
}

export function getItemStatus(progress: RoadmapProgress, itemId: string): ItemStatus {
  return progress[itemId]?.status ?? 'todo'
}

export function getCheckedItems(progress: RoadmapProgress, itemId: string): readonly string[] {
  return progress[itemId]?.checked ?? []
}

/**
 * 항목 상태를 바꾼 새 진행 상태를 돌려준다. 상태가 실제로 바뀌면 updatedAt을 today로 바꾼다.
 * 의존 관계는 보지 않는다. 선행 항목이 남아 있어도 사용자가 확인하면 완료 처리할 수 있어야 하기 때문이다.
 * (경고는 checkDependencies로 미리 보여준다)
 */
export function setItemStatus(
  progress: RoadmapProgress,
  itemId: string,
  status: ItemStatus,
  today: string,
): RoadmapProgress {
  const current = progress[itemId]
  if (current?.status === status) return progress
  return { ...progress, [itemId]: { status, updatedAt: today, checked: current?.checked ?? [] } }
}

/**
 * 준비물 체크를 켜고 끈 새 진행 상태를 돌려준다.
 * 체크는 상태 변경이 아니므로 updatedAt은 그대로 둔다 (기록이 없던 항목이면 today로 만든다).
 */
export function toggleChecklistItem(
  progress: RoadmapProgress,
  itemId: string,
  text: string,
  today: string,
): RoadmapProgress {
  const current = progress[itemId] ?? { status: 'todo', updatedAt: today, checked: [] }
  const checked = current.checked.includes(text)
    ? current.checked.filter((t) => t !== text)
    : [...current.checked, text]
  return { ...progress, [itemId]: { ...current, checked } }
}

/** 저장소에서 읽은 값을 검사해 올바른 항목만 남긴다 */
export function sanitizeProgress(raw: unknown): RoadmapProgress {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {}
  const result: Record<string, ItemProgress> = {}
  for (const [id, value] of Object.entries(raw)) {
    if (typeof value !== 'object' || value === null) continue
    const entry = value as Partial<ItemProgress>
    if (!ITEM_STATUSES.includes(entry.status as ItemStatus) || typeof entry.updatedAt !== 'string') continue
    const checked = Array.isArray(entry.checked) ? entry.checked.filter((t) => typeof t === 'string') : []
    result[id] = { status: entry.status as ItemStatus, updatedAt: entry.updatedAt, checked }
  }
  return result
}
