'use client'

import { DISPOSAL_CHANGE_EVENT } from '@/lib/disposal'
import { fingerprint, SYNCED_KEYS, toSyncValue, type AccountData, type SyncedKey } from '@/lib/auth'

/**
 * 브라우저 저장값 ↔ 계정(Neon DB) 맞추기 (2026-12-05).
 * 각 기능은 지금처럼 localStorage에만 저장한다. 여기서 바뀐 값을 찾아 서버(/api/auth/data)에 올리고,
 * 로그인할 때 계정 값을 localStorage에 내려받는다.
 *
 * 마지막으로 맞춘 값의 지문(fingerprint)을 SYNC_META_KEY에 둔다:
 * - 지금 값의 지문이 다르면 이 기기에서 바뀐 것 → 올린다
 * - 같은데 서버 값이 다르면 다른 기기에서 바뀐 것 → 내려받는다
 */
export const SYNC_META_KEY = 'closure-navigator:account-sync:v1'

/** 계정 값을 내려받거나 지울 때 함께 지우는 사본 (다른 값으로 다시 계산된다) */
const DERIVED_KEYS = ['closure-navigator:support-estimate:v1', 'closure-navigator:calendar-events:support:v1']

interface SyncMeta {
  userId: string
  /** 키 → 마지막으로 맞춘 값의 지문 (없으면 그 키는 비어 있음) */
  synced: Partial<Record<SyncedKey, string>>
}

function storage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function readSyncMeta(): SyncMeta | null {
  try {
    const meta = JSON.parse(storage()?.getItem(SYNC_META_KEY) ?? 'null') as SyncMeta | null
    return meta && typeof meta.userId === 'string' && typeof meta.synced === 'object' ? meta : null
  } catch {
    return null
  }
}

function writeSyncMeta(meta: SyncMeta | null) {
  const s = storage()
  if (!s) return
  if (meta) s.setItem(SYNC_META_KEY, JSON.stringify(meta))
  else s.removeItem(SYNC_META_KEY)
}

/** 같은 탭의 저장소 구독자(진단·로드맵·캘린더·물품 정리 등)에게 값이 바뀌었다고 알린다 */
function notify(keys: readonly string[]) {
  for (const key of keys) {
    window.dispatchEvent(new StorageEvent('storage', { key, newValue: storage()?.getItem(key) ?? null }))
  }
  window.dispatchEvent(new Event(DISPOSAL_CHANGE_EVENT))
}

/** 지금 브라우저 값 → 올릴 값 (없으면 null) */
function localSyncValue(key: SyncedKey): string | null {
  const raw = storage()?.getItem(key) ?? null
  return raw === null ? null : toSyncValue(key, raw)
}

/**
 * 계정 값으로 이 브라우저를 덮어쓴다 (로그인 직후). 계정에 없는 키는 지운다.
 * @param data 서버에서 받은 값 (없으면 모두 비움 = 회원가입 직후)
 */
export function applyAccountData(userId: string, data: AccountData = {}) {
  const s = storage()
  if (!s) return
  const synced: SyncMeta['synced'] = {}
  for (const key of SYNCED_KEYS) {
    const value = data[key]
    if (typeof value === 'string') {
      s.setItem(key, value)
      synced[key] = fingerprint(value)
    } else s.removeItem(key)
  }
  for (const key of DERIVED_KEYS) s.removeItem(key)
  writeSyncMeta({ userId, synced })
  notify([...SYNCED_KEYS, ...DERIVED_KEYS])
}

/** 로그아웃: 이 브라우저에서 계정 값을 지운다 (다음 사람이 보지 못하게) */
export function clearAccountData() {
  const s = storage()
  if (!s) return
  for (const key of [...SYNCED_KEYS, ...DERIVED_KEYS]) s.removeItem(key)
  writeSyncMeta(null)
  notify([...SYNCED_KEYS, ...DERIVED_KEYS])
}

/** 마지막으로 맞춘 뒤 이 기기에서 바뀐 값 (키 → 새 값, 지웠으면 null) */
export function collectLocalChanges(meta: SyncMeta): Record<string, string | null> {
  const changes: Record<string, string | null> = {}
  for (const key of SYNCED_KEYS) {
    const value = localSyncValue(key)
    const now = value === null ? undefined : fingerprint(value)
    if (now !== meta.synced[key]) {
      // 너무 커서 올릴 수 없는 값(toSyncValue가 null)인데 원래 값은 있으면 건너뛴다 (서버 값을 지우지 않게)
      if (value === null && storage()?.getItem(key) != null) continue
      changes[key] = value
    }
  }
  return changes
}

/** 바뀐 값을 서버에 올리고, 성공하면 지문을 갱신한다 */
export async function pushChanges(meta: SyncMeta, changes: Record<string, string | null>, keepalive = false): Promise<boolean> {
  const keys = Object.keys(changes) as SyncedKey[]
  if (keys.length === 0) return true
  const body = JSON.stringify({ changes })
  const response = await fetch('/api/auth/data', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body,
    // 페이지를 떠날 때도 끝까지 보내도록 (브라우저 한도 64KB를 넘으면 일반 요청으로)
    keepalive: keepalive && body.length < 60_000,
  })
  if (!response.ok) return false
  const latest = readSyncMeta()
  if (!latest || latest.userId !== meta.userId) return true // 그 사이 로그아웃·다른 계정 로그인
  for (const key of keys) {
    const value = changes[key]
    if (value === null) delete latest.synced[key]
    else latest.synced[key] = fingerprint(value)
  }
  writeSyncMeta(latest)
  return true
}

/**
 * 화면을 열 때 맞추기 (이미 로그인한 상태로 새로고침·재방문).
 * 이 기기에서 바뀐 값은 올리고, 바뀌지 않은 값 중 서버가 다른 것은 내려받는다.
 * 기록(meta)이 없거나 다른 계정 것이면 계정 값으로 덮어쓴다.
 */
export async function reconcileWithAccount(userId: string): Promise<void> {
  const response = await fetch('/api/auth/data', { cache: 'no-store' })
  if (!response.ok) return
  const { data } = (await response.json()) as { data: AccountData }
  const meta = readSyncMeta()
  if (!meta || meta.userId !== userId) {
    applyAccountData(userId, data)
    return
  }
  const s = storage()
  if (!s) return
  const pulled: string[] = []
  const local = collectLocalChanges(meta)
  for (const key of SYNCED_KEYS) {
    if (key in local) continue // 이 기기에서 바뀐 값이 우선
    const server = data[key]
    const serverPrint = typeof server === 'string' ? fingerprint(server) : undefined
    if (serverPrint === meta.synced[key]) continue
    if (typeof server === 'string') {
      s.setItem(key, server)
      meta.synced[key] = serverPrint
    } else {
      s.removeItem(key)
      delete meta.synced[key]
    }
    pulled.push(key)
  }
  writeSyncMeta(meta)
  if (pulled.length > 0) {
    for (const key of DERIVED_KEYS) s.removeItem(key)
    notify([...pulled, ...DERIVED_KEYS])
  }
  await pushChanges(meta, local)
}
