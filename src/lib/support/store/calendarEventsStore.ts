import type { SupportCalendarEvent } from '../logic/calendarEvents'

/**
 * 지원제도 캘린더 이벤트 저장 (브라우저 localStorage) — 캘린더 기능이 읽을 수 있게 남겨 두는 사본.
 * 진단 정보나 추가 질문 답이 바뀔 때마다(지원제도·로드맵 화면에서) 갱신한다.
 * 함수를 부를 때만 localStorage를 찾으므로 서버 렌더링 중에도 오류가 나지 않는다.
 */

export const SUPPORT_CALENDAR_STORAGE_KEY = 'closure-navigator:calendar-events:support:v1'

function getStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

/** 저장된 이벤트 목록. 없거나 손상됐거나 서버면 빈 배열 */
export function getStoredSupportCalendarEvents(): SupportCalendarEvent[] {
  const raw = getStorage()?.getItem(SUPPORT_CALENDAR_STORAGE_KEY)
  if (!raw) return []
  try {
    const data: unknown = JSON.parse(raw)
    if (!Array.isArray(data)) return []
    return data.filter(
      (e): e is SupportCalendarEvent =>
        typeof e === 'object' &&
        e !== null &&
        typeof e.id === 'string' &&
        typeof e.title === 'string' &&
        typeof e.date === 'string' &&
        typeof e.url === 'string',
    )
  } catch {
    return []
  }
}

/** 이벤트 목록을 저장한다. 저장소가 없으면 아무것도 하지 않고, 같은 값이면 다시 쓰지 않는다 */
export function saveSupportCalendarEvents(events: readonly SupportCalendarEvent[]): void {
  const storage = getStorage()
  if (!storage) return
  const next = JSON.stringify(events)
  if (storage.getItem(SUPPORT_CALENDAR_STORAGE_KEY) !== next) storage.setItem(SUPPORT_CALENDAR_STORAGE_KEY, next)
}
