import 'server-only'
import { requireDb } from '@/lib/shared/db/client'
import { isSyncedKey, MAX_SYNC_VALUE_CHARS } from '../syncKeys'
import type { AccountData, AuthUser } from '../types'
import { ensureAuthSchema } from './schema'

/**
 * 계정·계정 저장값 DB 접근 (서버 전용, 2026-12-05). 아이디는 validateLoginId를 거친 소문자 값만 받는다.
 */

async function db() {
  const sql = requireDb()
  await ensureAuthSchema(sql)
  return sql
}

/** 이미 쓰는 아이디인지 (대소문자 무시) */
export async function isLoginIdTaken(loginId: string): Promise<boolean> {
  const sql = await db()
  const rows = await sql.query('select 1 from users where lower(login_id) = $1 limit 1', [loginId])
  return rows.length > 0
}

/** 새 사용자. 이미 있는 아이디면 null (동시에 같은 아이디로 가입해도 하나만 성공) */
export async function createUser(loginId: string): Promise<AuthUser | null> {
  const sql = await db()
  try {
    // 커뮤니티 글쓴이 이름(nickname)도 아이디로 둔다
    const [row] = await sql.query('insert into users (login_id, nickname) values ($1, $1) returning id, login_id', [loginId])
    return row ? { id: String(row.id), loginId: String(row.login_id) } : null
  } catch (error) {
    if ((error as { code?: string }).code === '23505') return null // 고유 제약 위반 = 이미 있는 아이디
    throw error
  }
}

export async function findUserByLoginId(loginId: string): Promise<AuthUser | null> {
  const sql = await db()
  const [row] = await sql.query('select id, login_id from users where lower(login_id) = $1 limit 1', [loginId])
  return row ? { id: String(row.id), loginId: String(row.login_id) } : null
}

/** 계정에 저장된 값 전체 */
export async function getAccountData(userId: string): Promise<AccountData> {
  const sql = await db()
  const rows = await sql.query('select key, value from user_data where user_id = $1', [userId])
  const data: AccountData = {}
  for (const row of rows) if (isSyncedKey(row.key)) data[String(row.key)] = String(row.value)
  return data
}

/**
 * 계정 저장값 고치기. 값이 null이면 그 키를 지운다.
 * 허용한 키(SYNCED_KEYS)·길이만 받는다. 잘못된 입력이면 오류 메시지를 던진다.
 */
export async function updateAccountData(userId: string, changes: Record<string, string | null>): Promise<void> {
  const entries = Object.entries(changes)
  for (const [key, value] of entries) {
    if (!isSyncedKey(key)) throw new AccountDataError(`저장할 수 없는 항목이에요: ${key}`)
    if (value !== null && (typeof value !== 'string' || value.length > MAX_SYNC_VALUE_CHARS))
      throw new AccountDataError('저장할 값이 너무 크거나 형식이 맞지 않아요.')
  }
  const sql = await db()
  for (const [key, value] of entries) {
    if (value === null) await sql.query('delete from user_data where user_id = $1 and key = $2', [userId, key])
    else
      await sql.query(
        `insert into user_data (user_id, key, value) values ($1, $2, $3)
         on conflict (user_id, key) do update set value = excluded.value, updated_at = now()`,
        [userId, key, value],
      )
  }
}

export class AccountDataError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AccountDataError'
  }
}
