import 'server-only'
import { neon, type NeonQueryFunction } from '@neondatabase/serverless'

/**
 * Neon(PostgreSQL) 연결 — 서버 전용 (2026-12-03).
 * - 맨 위 `import 'server-only'` 때문에 클라이언트 컴포넌트에서 이 파일을 불러오면 빌드가 실패한다
 * - 연결 주소는 `process.env.DATABASE_URL`에서만 읽는다. NEXT_PUBLIC_ 접두사를 붙이지 않는다 (브라우저로 노출됨)
 * - DATABASE_URL이 없어도 앱은 죽지 않는다. `isDbConfigured()`로 확인하고 로컬 체험 모드로 돌아간다
 * - 쿼리는 값을 문자열에 붙이지 말고 매개변수로 넣는다: sql`... where id = ${id}` 또는 sql.query('... $1', [id])
 */

export type Sql = NeonQueryFunction<false, false>

let cached: { url: string; sql: Sql } | null = null

function databaseUrl(): string | null {
  const url = process.env.DATABASE_URL?.trim()
  return url ? url : null
}

/** DATABASE_URL이 설정돼 있으면 true */
export function isDbConfigured(): boolean {
  return databaseUrl() !== null
}

/** 쿼리 함수. DB가 설정되지 않았으면 null (오류를 던지지 않는다) */
export function getDb(): Sql | null {
  const url = databaseUrl()
  if (!url) return null
  if (cached?.url !== url) cached = { url, sql: neon(url) }
  return cached.sql
}

export class DbNotConfiguredError extends Error {
  constructor() {
    super('DB가 설정되지 않았습니다 (DATABASE_URL 없음).')
    this.name = 'DbNotConfiguredError'
  }
}

/** 쿼리 함수. DB가 설정되지 않았으면 DbNotConfiguredError — 서버 라우트에서 잡아 체험 모드 응답으로 바꾼다 */
export function requireDb(): Sql {
  const sql = getDb()
  if (!sql) throw new DbNotConfiguredError()
  return sql
}
