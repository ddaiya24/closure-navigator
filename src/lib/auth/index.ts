/**
 * 로그인 공개 API — 서버·브라우저 어디서나 쓸 수 있는 부분 (2026-12-05).
 * 서버 전용(DB·세션)은 '@/lib/auth/server/…', 화면은 '@/components/auth'.
 */
export { LOGIN_ID_MAX, LOGIN_ID_MIN, LOGIN_ID_RULE_TEXT, validateLoginId, type LoginIdCheck } from './loginId'
export { MAX_SYNC_VALUE_CHARS, SYNCED_KEYS, fingerprint, isSyncedKey, toSyncValue, type SyncedKey } from './syncKeys'
export type { AccountData, AuthSession, AuthUser } from './types'
