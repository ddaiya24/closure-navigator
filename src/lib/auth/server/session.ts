import 'server-only'
import { createHash, randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { getDb, requireDb } from '@/lib/shared/db/client'
import type { AuthUser } from '../types'
import { ensureAuthSchema } from './schema'

/**
 * 로그인 세션 (서버 전용, 2026-12-05).
 * - 쿠키 'fc_session'에 무작위 토큰(32바이트)을 넣는다. httpOnly라 브라우저 스크립트가 읽을 수 없다
 * - DB(auth_sessions)에는 토큰의 SHA-256만 저장한다
 * - 30일 동안 유지된다
 */
export const SESSION_COOKIE = 'fc_session'
const SESSION_DAYS = 30

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

/** 세션을 만들고 쿠키를 붙인다 (Route Handler에서만 부른다) */
export async function startSession(userId: string): Promise<void> {
  const sql = requireDb()
  await ensureAuthSchema(sql)
  const token = randomBytes(32).toString('base64url')
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000)
  await sql.query('insert into auth_sessions (token_hash, user_id, expires_at) values ($1, $2, $3)', [
    hashToken(token),
    userId,
    expires.toISOString(),
  ])
  // 오래된 세션 정리 (이 사용자 것만, 가볍게)
  await sql.query('delete from auth_sessions where user_id = $1 and expires_at < now()', [userId])
  const store = await cookies()
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires,
  })
}

/** 지금 요청의 로그인 사용자. 로그인하지 않았거나 DB가 없으면 null */
export async function getSessionUser(): Promise<AuthUser | null> {
  const sql = getDb()
  if (!sql) return null
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return null
  await ensureAuthSchema(sql)
  const [row] = await sql.query(
    `select u.id, u.login_id from auth_sessions s join users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now() and u.login_id is not null`,
    [hashToken(token)],
  )
  return row ? { id: String(row.id), loginId: String(row.login_id) } : null
}

/** 세션을 지우고 쿠키를 없앤다 (Route Handler에서만 부른다) */
export async function endSession(): Promise<void> {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  const sql = getDb()
  if (token && sql) {
    await ensureAuthSchema(sql)
    await sql.query('delete from auth_sessions where token_hash = $1', [hashToken(token)])
  }
  store.delete(SESSION_COOKIE)
}
