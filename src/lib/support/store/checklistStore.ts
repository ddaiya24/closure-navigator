/**
 * 지원제도 준비 서류 체크 저장소 (브라우저 localStorage).
 * 진단 정보 저장소와 같은 방식: 함수를 부를 때만 localStorage를 찾으므로 서버 렌더링 중에도 오류가 나지 않는다.
 * 저장 형식: { [제도 id]: 체크한 서류 문구[] } — 서류 목록 순서가 바뀌어도 체크가 유지되도록 문구로 저장한다.
 */

export const SUPPORT_CHECKLIST_STORAGE_KEY = 'closure-navigator:support-checklist:v1'

export type SupportChecklist = Readonly<Record<string, readonly string[]>>

type Listener = () => void

export const EMPTY_CHECKLIST: SupportChecklist = Object.freeze({})

const listeners = new Set<Listener>()

let cache: { raw: string | null; value: SupportChecklist } = { raw: null, value: EMPTY_CHECKLIST }

function getStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

function parse(raw: string): SupportChecklist {
  try {
    const data: unknown = JSON.parse(raw)
    if (typeof data !== 'object' || data === null) return EMPTY_CHECKLIST
    const result: Record<string, string[]> = {}
    for (const [id, items] of Object.entries(data)) {
      if (Array.isArray(items)) result[id] = items.filter((item): item is string => typeof item === 'string')
    }
    return result
  } catch {
    return EMPTY_CHECKLIST
  }
}

function notify() {
  for (const listener of listeners) listener()
}

/** 저장된 체크 상태 (없거나 서버에서는 빈 값) */
export function getChecklist(): SupportChecklist {
  const raw = getStorage()?.getItem(SUPPORT_CHECKLIST_STORAGE_KEY) ?? null
  if (raw !== cache.raw) cache = { raw, value: raw === null ? EMPTY_CHECKLIST : parse(raw) }
  return cache.value
}

/** 순수 함수: 서류 하나의 체크를 켜고 끈다 */
export function toggleChecklistItem(checklist: SupportChecklist, programId: string, item: string): SupportChecklist {
  const current = checklist[programId] ?? []
  const next = current.includes(item) ? current.filter((x) => x !== item) : [...current, item]
  const { [programId]: _removed, ...rest } = checklist
  return next.length > 0 ? { ...rest, [programId]: next } : rest
}

/** 서류 하나의 체크를 켜고 끄고 저장한다 */
export function toggleSupportDocument(programId: string, item: string): void {
  const storage = getStorage()
  if (!storage) throw new Error('브라우저 저장소를 사용할 수 없습니다.')
  storage.setItem(SUPPORT_CHECKLIST_STORAGE_KEY, JSON.stringify(toggleChecklistItem(getChecklist(), programId, item)))
  notify()
}

/** 체크 상태가 바뀔 때 알림을 받는다 (다른 탭 포함). 반환값을 호출하면 구독 해제 */
export function subscribeChecklist(listener: Listener): () => void {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === SUPPORT_CHECKLIST_STORAGE_KEY || event.key === null) listener()
  }
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage)
  }
}
