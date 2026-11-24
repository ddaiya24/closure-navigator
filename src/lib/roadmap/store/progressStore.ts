import { sanitizeProgress, type RoadmapProgress } from '../logic/progress'

/**
 * 로드맵 진행 상태 저장소 (브라우저 localStorage).
 * 진단 저장소(src/lib/shared/diagnosis/store.ts)와 같은 방식이다.
 * 진행 상태는 반드시 이 파일의 함수(또는 useRoadmapProgress 훅)로만 읽고 쓴다.
 * 나중에 서버 DB로 바꿀 때는 이 파일 내부만 교체하면 된다.
 */

export const ROADMAP_PROGRESS_STORAGE_KEY = 'closure-navigator:roadmap-progress:v1'

type Listener = () => void

const listeners = new Set<Listener>()

/** 기록이 없을 때 돌려주는 값 (항상 같은 객체라 React가 불필요하게 다시 그리지 않는다) */
const EMPTY: RoadmapProgress = Object.freeze({})

/** 같은 저장값이면 같은 객체를 돌려주기 위한 캐시 (React 리렌더링 무한 반복 방지) */
let cache: { raw: string | null; value: RoadmapProgress } = { raw: null, value: EMPTY }

function getStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    // 브라우저 설정으로 저장소 접근이 막힌 경우
    return null
  }
}

function parse(raw: string): RoadmapProgress {
  try {
    return sanitizeProgress(JSON.parse(raw))
  } catch {
    return EMPTY
  }
}

function notify() {
  for (const listener of listeners) listener()
}

/** 저장된 진행 상태를 읽는다. 없거나 손상됐으면 빈 객체 */
export function getRoadmapProgress(): RoadmapProgress {
  const raw = getStorage()?.getItem(ROADMAP_PROGRESS_STORAGE_KEY) ?? null
  if (raw !== cache.raw) {
    cache = { raw, value: raw === null ? EMPTY : parse(raw) }
  }
  return cache.value
}

/** 진행 상태 전체를 저장한다 */
export function saveRoadmapProgress(progress: RoadmapProgress): void {
  const storage = getStorage()
  if (!storage) throw new Error('브라우저 저장소를 사용할 수 없습니다.')
  storage.setItem(ROADMAP_PROGRESS_STORAGE_KEY, JSON.stringify(progress))
  notify()
}

/**
 * 현재 진행 상태를 받아 새 진행 상태를 돌려주는 함수로 고쳐 저장하고, 결과를 돌려준다.
 * 예: updateRoadmapProgress((p) => setItemStatus(p, 'lease.notify-landlord', 'done', todayString()))
 * 바뀐 것이 없으면 저장하지 않는다.
 */
export function updateRoadmapProgress(updater: (current: RoadmapProgress) => RoadmapProgress): RoadmapProgress {
  const current = getRoadmapProgress()
  const next = updater(current)
  if (next !== current) saveRoadmapProgress(next)
  return next
}

/** 저장된 진행 상태를 지운다 */
export function clearRoadmapProgress(): void {
  getStorage()?.removeItem(ROADMAP_PROGRESS_STORAGE_KEY)
  notify()
}

/**
 * 진행 상태가 바뀔 때 알림을 받는다. (다른 브라우저 탭에서 바뀐 것도 포함)
 * 반환값을 호출하면 구독을 해제한다.
 */
export function subscribeRoadmapProgress(listener: Listener): () => void {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === ROADMAP_PROGRESS_STORAGE_KEY || event.key === null) listener()
  }
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage)
  }
}
