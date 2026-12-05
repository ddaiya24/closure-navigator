/**
 * 사용자가 '지원제도 확정'을 누른 제도 저장소 (브라우저 localStorage).
 * 준비 서류 체크 저장소와 같은 방식: 함수를 부를 때만 localStorage를 찾으므로 서버 렌더링 중에도 오류가 나지 않는다.
 * 저장 형식: 확정한 제도 id 배열
 */

export const SUPPORT_CONFIRMED_STORAGE_KEY = 'closure-navigator:support-confirmed:v1'

export type SupportConfirmed = readonly string[]

type Listener = () => void

export const EMPTY_CONFIRMED: SupportConfirmed = Object.freeze([])

const listeners = new Set<Listener>()

let cache: { raw: string | null; value: SupportConfirmed } = { raw: null, value: EMPTY_CONFIRMED }

function getStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

function parse(raw: string): SupportConfirmed {
  try {
    const data: unknown = JSON.parse(raw)
    if (!Array.isArray(data)) return EMPTY_CONFIRMED
    return [...new Set(data.filter((id): id is string => typeof id === 'string' && id !== ''))]
  } catch {
    return EMPTY_CONFIRMED
  }
}

function notify() {
  for (const listener of listeners) listener()
}

/** 확정한 제도 id 목록 (없거나 서버에서는 빈 값) */
export function getConfirmed(): SupportConfirmed {
  const raw = getStorage()?.getItem(SUPPORT_CONFIRMED_STORAGE_KEY) ?? null
  if (raw !== cache.raw) cache = { raw, value: raw === null ? EMPTY_CONFIRMED : parse(raw) }
  return cache.value
}

/** 순수 함수: 제도 하나의 확정 여부를 바꾼다 */
export function setConfirmedIn(confirmed: SupportConfirmed, programId: string, value: boolean): SupportConfirmed {
  const rest = confirmed.filter((id) => id !== programId)
  return value ? [...rest, programId] : rest
}

/** 제도 하나를 확정하거나 확정을 취소하고 저장한다 */
export function setSupportConfirmed(programId: string, value: boolean): void {
  const storage = getStorage()
  if (!storage) throw new Error('브라우저 저장소를 사용할 수 없습니다.')
  storage.setItem(SUPPORT_CONFIRMED_STORAGE_KEY, JSON.stringify(setConfirmedIn(getConfirmed(), programId, value)))
  notify()
}

/** 확정 목록이 바뀔 때 알림을 받는다 (다른 탭 포함). 반환값을 호출하면 구독 해제 */
export function subscribeConfirmed(listener: Listener): () => void {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === SUPPORT_CONFIRMED_STORAGE_KEY || event.key === null) listener()
  }
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage)
  }
}
