/**
 * 계정에 저장(동기화)하는 브라우저 저장값 목록 (순수 데이터·함수, 2026-12-05).
 * 각 기능은 지금처럼 localStorage에 저장하고, 로그인한 동안 AccountSync가 바뀐 값을 Neon DB(user_data)에 올린다.
 * 키를 더하거나 빼면 SHARED_CHANGES.md에 기록한다.
 *
 * 넣지 않는 것: 다른 값으로 다시 계산되는 사본(지원금 추정·지원 일정 이벤트), 커뮤니티(글은 따로 DB/체험 저장소),
 * 랜딩 등장 효과 기록처럼 기기마다 달라도 되는 값
 */
import { DISPOSAL_STORAGE_KEY, stripPhotos, type DisposalSession } from '@/lib/disposal'

export const SYNCED_KEYS = [
  'closure-navigator:diagnosis:v1', // 상황 진단
  'closure-navigator:roadmap-progress:v1', // 로드맵 진행
  'closure-navigator:support-extra:v1', // 지원제도 추가 질문 답
  'closure-navigator:support-checklist:v1', // 지원제도 준비 서류 체크
  'closure-navigator:support-confirmed:v1', // 지원제도 확정
  'closure-navigator:finance:v1', // 재무·세금 입력
  'closure-support.schedules.v1', // 캘린더 개인 일정
  'closure-support.calendar-preferences.v1', // 캘린더 설정
  DISPOSAL_STORAGE_KEY, // 물품 정리 (사진은 빼고 올린다)
] as const

export type SyncedKey = (typeof SYNCED_KEYS)[number]

export function isSyncedKey(key: unknown): key is SyncedKey {
  return typeof key === 'string' && (SYNCED_KEYS as readonly string[]).includes(key)
}

/** 값 하나의 최대 길이 (문자 수). 서버도 같은 값으로 거절한다 */
export const MAX_SYNC_VALUE_CHARS = 1_000_000

/**
 * 서버에 올릴 값으로 바꾼다. 물품 정리는 사진(data URL)을 빼고 올린다 (용량이 커서).
 * 사진을 빼도 너무 크면 null (올리지 않는다).
 */
export function toSyncValue(key: SyncedKey, raw: string): string | null {
  let value = raw
  if (key === DISPOSAL_STORAGE_KEY) {
    try {
      const data = JSON.parse(raw) as { session?: DisposalSession | null }
      if (data && data.session) value = JSON.stringify({ ...data, session: stripPhotos(data.session) })
    } catch {
      // 깨진 값은 그대로 올린다 (물품 정리 저장소가 읽을 때 버린다)
    }
  }
  return value.length <= MAX_SYNC_VALUE_CHARS ? value : null
}

/** 같은 값인지 빠르게 비교하기 위한 짧은 지문 (FNV-1a 32비트 + 길이) */
export function fingerprint(value: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return `${(hash >>> 0).toString(36)}.${value.length}`
}
