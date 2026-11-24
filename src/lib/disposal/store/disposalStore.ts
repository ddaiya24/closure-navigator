import { DAILY_ANALYSIS_LIMIT } from '../config'
import type { DisposalSession, PriceSample } from '../types'

// 사진 기능 localStorage 저장소. 키는 팀 규칙대로 'closure-navigator:disposal:v1' 하나에
// 가격 검색 캐시, 작업 상태(session), 하루 분석 횟수(usage)를 함께 둔다.
// 브라우저에서만 쓸 수 있으므로 이벤트 처리나 useEffect 안에서 호출한다(서버 렌더링 중 호출 금지).

export const DISPOSAL_STORAGE_KEY = 'closure-navigator:disposal:v1'
/** 같은 탭 안에서 저장이 바뀌었음을 알리는 이벤트 이름 */
export const DISPOSAL_CHANGE_EVENT = 'closure-navigator:disposal-change'
/**
 * 저장 문자열 상한. 브라우저 localStorage 한도(보통 약 5MB, 문자 수 기준)보다 조금 작게 잡아
 * 다른 기능의 저장 공간을 남긴다. 넘으면 사진을 빼고 저장한다.
 */
export const MAX_STORAGE_CHARS = 4_000_000

interface CachedSamples {
  samples: PriceSample[]
  savedAt: string
}

interface DisposalStorage {
  version: 1
  priceCache: Record<string, CachedSamples>
  session: DisposalSession | null
  usage: { date: string; count: number } | null
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

function defaultStorage(): StorageLike | null {
  return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null
}

function empty(): DisposalStorage {
  return { version: 1, priceCache: {}, session: null, usage: null }
}

function read(storage: StorageLike): DisposalStorage {
  try {
    const parsed = JSON.parse(storage.getItem(DISPOSAL_STORAGE_KEY) ?? 'null') as Partial<DisposalStorage> | null
    if (parsed && parsed.version === 1) {
      return {
        version: 1,
        priceCache: parsed.priceCache && typeof parsed.priceCache === 'object' ? parsed.priceCache : {},
        session: parsed.session && typeof parsed.session === 'object' ? parsed.session : null,
        usage: parsed.usage && typeof parsed.usage === 'object' ? parsed.usage : null,
      }
    }
  } catch {
    // 깨진 값은 버리고 새로 시작한다
  }
  return empty()
}

/** 저장하고 같은 탭의 구독자에게 알린다. 실패하면 false */
function write(storage: StorageLike, data: DisposalStorage): boolean {
  try {
    storage.setItem(DISPOSAL_STORAGE_KEY, JSON.stringify(data))
  } catch {
    return false
  }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(DISPOSAL_CHANGE_EVENT))
  return true
}

// ── 가격 검색 캐시 ──

/** 같은 검색어로 보는 기준: 앞뒤·연속 공백 정리, 소문자 */
export function normalizeQuery(query: string): string {
  return query.trim().replace(/\s+/g, ' ').toLowerCase()
}

export function getCachedSamples(query: string, storage = defaultStorage()): PriceSample[] | null {
  if (!storage) return null
  return read(storage).priceCache[normalizeQuery(query)]?.samples ?? null
}

export function saveCachedSamples(query: string, samples: PriceSample[], storage = defaultStorage(), now = new Date()): void {
  if (!storage) return
  const data = read(storage)
  data.priceCache[normalizeQuery(query)] = { samples, savedAt: now.toISOString() }
  // 저장 공간이 가득 차도 화면은 계속 동작한다(다음에 다시 검색할 뿐)
  write(storage, data)
}

// ── 작업 상태 ──

export function loadSession(storage = defaultStorage()): DisposalSession | null {
  if (!storage) return null
  return read(storage).session
}

/** 사진 data URL과 직접 넣은 사진을 뺀 작업 상태 */
export function stripPhotos(session: DisposalSession): DisposalSession {
  return {
    ...session,
    photos: session.photos.map((photo) => ({ ...photo, dataUrl: null })),
    customCovers: {},
    photosDropped: session.photos.length > 0 || Object.keys(session.customCovers).length > 0 || session.photosDropped,
  }
}

export interface SaveResult {
  ok: boolean
  /** 용량 때문에 사진을 빼고 저장했는지 */
  photosDropped: boolean
}

/**
 * 작업 상태 저장. 한도(MAX_STORAGE_CHARS)를 넘거나 브라우저가 거절하면 사진만 빼고 다시 저장한다.
 */
export function saveSession(session: DisposalSession, storage = defaultStorage(), maxChars = MAX_STORAGE_CHARS): SaveResult {
  if (!storage) return { ok: false, photosDropped: false }
  const data = read(storage)
  const full = { ...data, session }
  if (JSON.stringify(full).length <= maxChars && write(storage, full)) {
    return { ok: true, photosDropped: session.photosDropped }
  }
  const stripped = { ...data, session: stripPhotos(session) }
  const ok = write(storage, stripped)
  return { ok, photosDropped: ok && stripped.session.photosDropped }
}

/** '전체 삭제': 작업 상태와 가격 검색 캐시를 지운다. 하루 분석 횟수는 남긴다(제한을 지키기 위해). */
export function clearDisposalData(storage = defaultStorage()): boolean {
  if (!storage) return false
  const data = read(storage)
  return write(storage, { ...empty(), usage: data.usage })
}

// ── 하루 분석 횟수 (브라우저별) ──

/** 브라우저 기준 오늘 날짜 'YYYY-MM-DD' */
export function localDateString(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function getAnalysisUsage(today = localDateString(), storage = defaultStorage()): number {
  if (!storage) return 0
  const usage = read(storage).usage
  return usage && usage.date === today ? usage.count : 0
}

export function getRemainingAnalyses(today = localDateString(), storage = defaultStorage()): number {
  return Math.max(0, DAILY_ANALYSIS_LIMIT - getAnalysisUsage(today, storage))
}

/** 분석한 사진 수를 더하고, 더한 뒤 오늘 쓴 횟수를 돌려준다 */
export function addAnalysisUsage(count: number, today = localDateString(), storage = defaultStorage()): number {
  if (!storage) return 0
  const data = read(storage)
  const used = (data.usage && data.usage.date === today ? data.usage.count : 0) + count
  write(storage, { ...data, usage: { date: today, count: used } })
  return used
}

// ── 다른 기능에서 변경 구독 ──

/** 저장 내용이 바뀌면 listener를 부른다(같은 탭·다른 탭 모두). 구독 해제 함수를 돌려준다. */
export function subscribeDisposal(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === DISPOSAL_STORAGE_KEY) listener()
  }
  window.addEventListener(DISPOSAL_CHANGE_EVENT, listener)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(DISPOSAL_CHANGE_EVENT, listener)
    window.removeEventListener('storage', onStorage)
  }
}
