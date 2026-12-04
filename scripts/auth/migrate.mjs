// 로그인·계정 저장 테이블 만들기 (2026-12-05). 몇 번 실행해도 결과가 같다.
//
// 실행 (프로젝트 폴더에서, .env.local에 DATABASE_URL이 있어야 한다):
//   node --env-file=.env.local scripts/auth/migrate.mjs
//
// 실행하지 않아도 앱은 동작한다: 서버가 처음 로그인 기능을 쓸 때 같은 SQL로 만든다.
// SQL은 src/lib/auth/server/schema.ts의 AUTH_SCHEMA_SQL과 같다 — 바꾸면 함께 바꾼다.

import { neon } from '@neondatabase/serverless'

const STATEMENTS = [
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
]

const url = process.env.DATABASE_URL?.trim()
if (!url) {
  console.error('DATABASE_URL이 없습니다. .env.local에 넣은 뒤 다음처럼 실행해 주세요:')
  console.error('  node --env-file=.env.local scripts/auth/migrate.mjs')
  process.exit(1)
}

const sql = neon(url)
for (const statement of STATEMENTS) await sql.query(statement)
console.log('로그인 테이블 준비 완료 (users.login_id, auth_sessions, user_data)')
