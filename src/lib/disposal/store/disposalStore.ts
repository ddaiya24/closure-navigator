import type { PriceSample } from '../types'

// 사진 기능 localStorage 저장소. 키는 팀 규칙대로 'closure-navigator:disposal:v1'.
// 브라우저에서만 쓸 수 있으므로 이벤트 처리나 useEffect 안에서 호출한다(서버 렌더링 중 호출 금지).

export const DISPOSAL_STORAGE_KEY = 'closure-navigator:disposal:v1'

interface CachedSamples {
  samples: PriceSample[]
  savedAt: string
}

interface DisposalStorage {
  version: 1
  priceCache: Record<string, CachedSamples>
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

function defaultStorage(): StorageLike | null {
  return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null
}

/** 같은 검색어로 보는 기준: 앞뒤·연속 공백 정리, 소문자 */
export function normalizeQuery(query: string): string {
  return query.trim().replace(/\s+/g, ' ').toLowerCase()
}

function read(storage: StorageLike): DisposalStorage {
  try {
    const parsed = JSON.parse(storage.getItem(DISPOSAL_STORAGE_KEY) ?? 'null') as Partial<DisposalStorage> | null
    if (parsed && parsed.version === 1 && typeof parsed.priceCache === 'object' && parsed.priceCache) {
      return { version: 1, priceCache: parsed.priceCache }
    }
  } catch {
    // 깨진 값은 버리고 새로 시작한다
  }
  return { version: 1, priceCache: {} }
}

export function getCachedSamples(query: string, storage = defaultStorage()): PriceSample[] | null {
  if (!storage) return null
  return read(storage).priceCache[normalizeQuery(query)]?.samples ?? null
}

export function saveCachedSamples(query: string, samples: PriceSample[], storage = defaultStorage(), now = new Date()): void {
  if (!storage) return
  const data = read(storage)
  data.priceCache[normalizeQuery(query)] = { samples, savedAt: now.toISOString() }
  try {
    storage.setItem(DISPOSAL_STORAGE_KEY, JSON.stringify(data))
  } catch {
    // 저장 공간이 가득 차도 화면은 계속 동작한다(다음에 다시 검색할 뿐)
  }
}
