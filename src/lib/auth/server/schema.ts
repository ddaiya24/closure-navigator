import 'server-only'
import type { Sql } from '@/lib/shared/db/client'

/**
 * 로그인·계정 저장에 필요한 테이블 (2026-12-05). 처음 쓰일 때 한 번 만든다 (몇 번 실행해도 결과가 같다).
 * - users.login_id: 로그인 아이디 (소문자로 저장, 대소문자 무시 중복 금지). 커뮤니티 체험 사용자는 비어 있다
 * - auth_sessions: 로그인 세션. 쿠키의 무작위 토큰은 SHA-256으로만 저장한다 (DB가 새어도 토큰을 알 수 없게)
 * - user_data: 계정에 저장한 브라우저 저장값 (키 → 문자열)
 * 같은 SQL이 scripts/auth/migrate.mjs에도 있다 — 바꾸면 함께 바꾼다.
 */
export const AUTH_SCHEMA_SQL = [
  `alter table users add column if not exists login_id text`,
  `create unique index if not exists users_login_id_lower_key on users (lower(login_id))`,
  `create table if not exists auth_sessions (
     token_hash text primary key,
     user_id uuid not null references users(id) on delete cascade,
     created_at timestamptz not null default now(),
     expires_at timestamptz not null
   )`,
  `create index if not exists auth_sessions_user_id_idx on auth_sessions (user_id)`,
  `create table if not exists user_data (
     user_id uuid not null references users(id) on delete cascade,
     key text not null,
     value text not null,
     updated_at timestamptz not null default now(),
     primary key (user_id, key)
   )`,
] as const

let ready: Promise<void> | null = null

/** 테이블이 없으면 만든다. 서버 프로세스마다 한 번만 실행하고, 실패하면 다음 요청에서 다시 시도한다 */
export function ensureAuthSchema(sql: Sql): Promise<void> {
  if (!ready) {
    ready = (async () => {
      for (const statement of AUTH_SCHEMA_SQL) await sql.query(statement)
    })().catch((error: unknown) => {
      ready = null
      throw error
    })
  }
  return ready
}
