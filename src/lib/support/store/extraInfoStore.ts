import type { SupportClosureStatus, SupportExtraInfo } from '../data/types'

/**
 * 지원제도 추가 질문 저장소 (브라우저 localStorage).
 * 진단 정보 저장소(src/lib/shared/diagnosis/store.ts)와 같은 방식이다.
 * - localStorage는 함수를 부를 때만 찾는다. 서버 렌더링 중에는 저장소가 없어 빈 값으로 동작한다 (오류 없음)
 * - 화면에서는 useSupportExtraInfo 훅('@/components/support/hooks/useSupportExtraInfo')으로 쓴다
 */

export const SUPPORT_EXTRA_STORAGE_KEY = 'closure-navigator:support-extra:v1'

type Listener = () => void

/** 저장된 값이 없을 때 돌려주는 빈 값 (항상 같은 객체) */
export const EMPTY_EXTRA_INFO: SupportExtraInfo = Object.freeze({})

const listeners = new Set<Listener>()

/** 같은 저장값이면 같은 객체를 돌려주기 위한 캐시 (React 리렌더링 무한 반복 방지) */
let cache: { raw: string | null; value: SupportExtraInfo } = { raw: null, value: EMPTY_EXTRA_INFO }

function getStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    // 브라우저 설정으로 저장소 접근이 막힌 경우
    return null
  }
}

const DATE = /^\d{4}-\d{2}-\d{2}$/
const CLOSURE_STATUSES: readonly SupportClosureStatus[] = ['planned', 'closed']

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

function nonNegative(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined
}

/**
 * 알려진 필드만 올바른 타입으로 남긴다 (손상되거나 예전 형식인 저장값 대비).
 * 빈 값은 필드를 아예 넣지 않는다.
 */
export function normalizeExtraInfo(data: unknown): SupportExtraInfo {
  if (typeof data !== 'object' || data === null) return {}
  const record = data as Record<string, unknown>
  const result: SupportExtraInfo = {}

  const region = typeof record.region === 'object' && record.region !== null ? (record.region as Record<string, unknown>) : {}
  const sido = text(region.sido)
  const sigungu = text(region.sigungu)
  if (sido || sigungu) result.region = { ...(sido && { sido }), ...(sigungu && { sigungu }) }

  const area = nonNegative(record.storeAreaPyeong)
  if (area !== undefined) result.storeAreaPyeong = area
  const sales = nonNegative(record.annualSales)
  if (sales !== undefined) result.annualSales = sales
  if (CLOSURE_STATUSES.includes(record.closureStatus as SupportClosureStatus))
    result.closureStatus = record.closureStatus as SupportClosureStatus
  if (typeof record.closedDate === 'string' && DATE.test(record.closedDate)) result.closedDate = record.closedDate

  return result
}

function parse(raw: string): SupportExtraInfo {
  try {
    return normalizeExtraInfo(JSON.parse(raw))
  } catch {
    return EMPTY_EXTRA_INFO
  }
}

function notify() {
  for (const listener of listeners) listener()
}

/** 저장된 추가 질문 답을 읽는다. 없거나 손상됐으면 빈 값 (서버에서도 빈 값) */
export function getExtraInfo(): SupportExtraInfo {
  const raw = getStorage()?.getItem(SUPPORT_EXTRA_STORAGE_KEY) ?? null
  if (raw !== cache.raw) {
    cache = { raw, value: raw === null ? EMPTY_EXTRA_INFO : parse(raw) }
  }
  return cache.value
}

/** 추가 질문 답 전체를 저장한다 */
export function saveExtraInfo(info: SupportExtraInfo): void {
  const storage = getStorage()
  if (!storage) throw new Error('브라우저 저장소를 사용할 수 없습니다.')
  storage.setItem(SUPPORT_EXTRA_STORAGE_KEY, JSON.stringify(normalizeExtraInfo(info)))
  notify()
}

/** 일부 답만 고쳐 저장하고, 바뀐 값을 돌려준다 (undefined로 주면 그 답을 지운다) */
export function updateExtraInfo(patch: Partial<SupportExtraInfo>): SupportExtraInfo {
  const next = { ...getExtraInfo(), ...patch }
  saveExtraInfo(next)
  return getExtraInfo()
}

/** 저장된 추가 질문 답을 지운다 */
export function clearExtraInfo(): void {
  getStorage()?.removeItem(SUPPORT_EXTRA_STORAGE_KEY)
  notify()
}

/**
 * 추가 질문 답이 바뀔 때 알림을 받는다 (다른 브라우저 탭에서 바뀐 것도 포함).
 * 반환값을 호출하면 구독을 해제한다.
 */
export function subscribeExtraInfo(listener: Listener): () => void {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === SUPPORT_EXTRA_STORAGE_KEY || event.key === null) listener()
  }
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage)
  }
}
