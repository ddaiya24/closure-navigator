import { inferLicensedIndustry } from './industry'
import { DEFAULT_LEASE_NOTICE_MONTHS, type Diagnosis } from './types'

/**
 * 진단 정보 저장소 (브라우저 localStorage).
 * 진단 정보는 반드시 이 파일의 함수로만 읽고 쓴다.
 * 나중에 서버 DB로 바꿀 때는 이 파일 내부만 교체하면 된다.
 */

export const DIAGNOSIS_STORAGE_KEY = 'closure-navigator:diagnosis:v1'

type Listener = () => void

const listeners = new Set<Listener>()

/** 같은 저장값이면 같은 객체를 돌려주기 위한 캐시 (React 리렌더링 무한 반복 방지) */
let cache: { raw: string | null; value: Diagnosis | null } = { raw: null, value: null }

function getStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    // 브라우저 설정으로 저장소 접근이 막힌 경우
    return null
  }
}

function parse(raw: string): Diagnosis | null {
  try {
    const data: unknown = JSON.parse(raw)
    if (typeof data !== 'object' || data === null) return null
    const record = data as Partial<Diagnosis>
    if (typeof record.industry !== 'string' || typeof record.closureDate !== 'string') return null
    return { ...record, leaseNoticeMonths: record.leaseNoticeMonths ?? DEFAULT_LEASE_NOTICE_MONTHS } as Diagnosis
  } catch {
    return null
  }
}

function notify() {
  for (const listener of listeners) listener()
}

/** 저장된 진단 정보를 읽는다. 없거나 손상됐으면 null. */
export function getDiagnosis(): Diagnosis | null {
  const raw = getStorage()?.getItem(DIAGNOSIS_STORAGE_KEY) ?? null
  if (raw !== cache.raw) {
    cache = { raw, value: raw === null ? null : parse(raw) }
  }
  return cache.value
}

/** 진단 정보 전체를 저장한다. */
export function saveDiagnosis(diagnosis: Diagnosis): void {
  const storage = getStorage()
  if (!storage) throw new Error('브라우저 저장소를 사용할 수 없습니다.')
  storage.setItem(DIAGNOSIS_STORAGE_KEY, JSON.stringify(diagnosis))
  notify()
}

/**
 * 일부 필드만 고쳐 저장하고, 바뀐 진단 정보를 돌려준다.
 * - 저장된 진단 정보가 없으면 아무것도 하지 않고 null을 돌려준다.
 * - 업종을 바꾸면서 isLicensedIndustry를 따로 주지 않으면 새 업종 기준으로 다시 계산한다.
 */
export function updateDiagnosis(patch: Partial<Diagnosis>): Diagnosis | null {
  const current = getDiagnosis()
  if (!current) return null
  const next: Diagnosis = { ...current, ...patch }
  if (patch.industry !== undefined && patch.isLicensedIndustry === undefined) {
    next.isLicensedIndustry = inferLicensedIndustry(patch.industry)
  }
  saveDiagnosis(next)
  return next
}

/** 저장된 진단 정보를 지운다. */
export function clearDiagnosis(): void {
  getStorage()?.removeItem(DIAGNOSIS_STORAGE_KEY)
  notify()
}

/**
 * 진단 정보가 바뀔 때 알림을 받는다. (다른 브라우저 탭에서 바뀐 것도 포함)
 * 반환값을 호출하면 구독을 해제한다.
 */
export function subscribeDiagnosis(listener: Listener): () => void {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === DIAGNOSIS_STORAGE_KEY || event.key === null) listener()
  }
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage)
  }
}
