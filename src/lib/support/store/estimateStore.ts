import type { SupportEstimate } from '../logic/estimate'

/**
 * 예상 수령액 저장 (브라우저 localStorage) — 재무·세금 시뮬레이터가 읽을 수 있게 남겨 두는 사본.
 * 지원제도 화면이 판정할 때마다 갱신한다. 최신 값이 필요하면 getExpectedSupport를 직접 부르는 것이 정확하다.
 * 함수를 부를 때만 localStorage를 찾으므로 서버 렌더링 중에도 오류가 나지 않는다.
 */

export const SUPPORT_ESTIMATE_STORAGE_KEY = 'closure-navigator:support-estimate:v1'

export interface StoredSupportEstimate extends SupportEstimate {
  /** 계산한 날짜 (YYYY-MM-DD) */
  calculatedOn: string
}

function getStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

/** 저장된 예상 수령액. 없거나 손상됐거나 서버면 null */
export function getStoredSupportEstimate(): StoredSupportEstimate | null {
  const raw = getStorage()?.getItem(SUPPORT_ESTIMATE_STORAGE_KEY)
  if (!raw) return null
  try {
    const data = JSON.parse(raw) as Partial<StoredSupportEstimate>
    if (typeof data.total !== 'number' || !Array.isArray(data.items) || !Array.isArray(data.excludedPrograms)) return null
    // unreviewedPrograms는 2026-11-23에 추가 — 그 전에 저장된 값에는 없다
    return { ...data, unreviewedPrograms: Array.isArray(data.unreviewedPrograms) ? data.unreviewedPrograms : [] } as StoredSupportEstimate
  } catch {
    return null
  }
}

/**
 * 예상 수령액을 저장한다. 저장소가 없으면(서버 등) 아무것도 하지 않는다.
 * 같은 값이면 다시 쓰지 않는다 (다른 탭에 불필요한 storage 이벤트가 가지 않게).
 */
export function saveSupportEstimate(estimate: SupportEstimate, calculatedOn: string): void {
  const storage = getStorage()
  if (!storage) return
  const next = JSON.stringify({ ...estimate, calculatedOn } satisfies StoredSupportEstimate)
  if (storage.getItem(SUPPORT_ESTIMATE_STORAGE_KEY) !== next) storage.setItem(SUPPORT_ESTIMATE_STORAGE_KEY, next)
}
