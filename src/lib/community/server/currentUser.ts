import 'server-only'
import { getSessionUser } from '@/lib/auth/server/session'
import { requireDb } from '@/lib/shared/db/client'
import { DEMO_USERS, DEMO_USER_HEADER, isDemoKey, type DemoKey } from '../demoUsers'

/**
 * 지금 요청을 보낸 사용자 (서버 전용, 2026-12-03).
 *
 * ⚠️ 공통 로그인 연결 시 교체할 부분 ⚠️
 * 아직 공통 로그인이 없어 요청 헤더 `x-demo-user: demo-a | demo-b`(화면의 '체험 사용자' 선택)로 작성자를 정한다.
 * 이 값은 누구나 보낼 수 있으므로 실제 사용자 확인이 아니다 — 체험용으로만 쓴다.
 * 로그인을 붙일 때는 이 함수 안에서 서버 세션(쿠키 등)을 확인해 users.id를 돌려주도록 바꾸기만 하면 된다.
 * 라우트·저장 함수는 이 함수의 결과(users.id, uuid)만 쓰고, 요청 본문의 작성자 값은 절대 믿지 않는다.
 */

export interface CurrentUser {
  /** users.id (uuid) */
  id: string
  name: string
  /** 로그인한 계정이면 true, 체험 사용자면 false (2026-12-05) */
  account: boolean
}

export { DEMO_USER_HEADER }

/** 체험 사용자 → users 행. 같은 닉네임이 있으면 그 행(가장 먼저 만든 것), 없으면 고정 id로 만든다 */
const resolved = new Map<DemoKey, Promise<CurrentUser>>()

function resolveDemoUser(key: DemoKey): Promise<CurrentUser> {
  let pending = resolved.get(key)
  if (!pending) {
    pending = (async () => {
      const sql = requireDb()
      const demo = DEMO_USERS[key]
      const find = () => sql.query('select id, nickname from users where nickname = $1 order by created_at, id limit 1', [demo.name])
      let [row] = await find()
      if (!row) {
        await sql.query('insert into users (id, nickname) values ($1, $2) on conflict (id) do nothing', [demo.id, demo.name])
        ;[row] = await find()
      }
      if (!row) throw new Error(`체험 사용자(${demo.name})를 만들지 못했습니다.`)
      return { id: String(row.id), name: String(row.nickname), account: false }
    })().catch((error: unknown) => {
      resolved.delete(key) // 다음 요청에서 다시 시도
      throw error
    })
    resolved.set(key, pending)
  }
  return pending
}

/**
 * 로그인했으면 그 계정 (2026-12-05, 공통 로그인 연결: 쿠키 세션으로 서버가 확인 — 이때 체험 사용자 헤더는 무시한다).
 * 로그인하지 않았으면 체험 사용자(x-demo-user), 그것도 없으면 null
 */
export async function getCurrentUser(request: Request): Promise<CurrentUser | null> {
  const account = await getSessionUser()
  if (account) return { id: account.id, name: account.loginId, account: true }
  const key = request.headers.get(DEMO_USER_HEADER)
  if (!isDemoKey(key)) return null
  return resolveDemoUser(key)
}
