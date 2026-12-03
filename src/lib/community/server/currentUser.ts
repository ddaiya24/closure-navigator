import 'server-only'
import { requireDb } from '@/lib/shared/db/client'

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
}

export const DEMO_USER_HEADER = 'x-demo-user'

/** 체험 사용자 → users 테이블의 고정 행 (처음 요청 때 없으면 만든다) */
const DEMO_USERS = {
  'demo-a': { id: 'de000000-0000-4000-8000-00000000000a', name: '체험 사용자 A' },
  'demo-b': { id: 'de000000-0000-4000-8000-00000000000b', name: '체험 사용자 B' },
} as const satisfies Record<string, CurrentUser>

let demoUsersReady: Promise<void> | null = null

function ensureDemoUsers(): Promise<void> {
  demoUsersReady ??= (async () => {
    const sql = requireDb()
    const [a, b] = [DEMO_USERS['demo-a'], DEMO_USERS['demo-b']]
    await sql.query('insert into users (id, nickname) values ($1, $2), ($3, $4) on conflict (id) do nothing', [a.id, a.name, b.id, b.name])
  })().catch((error: unknown) => {
    demoUsersReady = null // 다음 요청에서 다시 시도
    throw error
  })
  return demoUsersReady
}

/** 로그인(체험 사용자 선택)하지 않았으면 null */
export async function getCurrentUser(request: Request): Promise<CurrentUser | null> {
  const key = request.headers.get(DEMO_USER_HEADER)
  if (key !== 'demo-a' && key !== 'demo-b') return null
  await ensureDemoUsers()
  return DEMO_USERS[key]
}
