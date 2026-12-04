import { validateLoginId } from '@/lib/auth'
import { createUser } from '@/lib/auth/server/repository'
import { startSession } from '@/lib/auth/server/session'
import { isDbConfigured } from '@/lib/shared/db/client'

/** POST /api/auth/signup { loginId } → 새 계정을 만들고 로그인한다 (2026-12-05) */
export async function POST(request: Request) {
  if (!isDbConfigured()) return Response.json({ error: '지금은 회원가입을 할 수 없어요. 관리자에게 서버 DB 설정을 확인해 달라고 해 주세요.' }, { status: 503 })
  const body = (await request.json().catch(() => null)) as { loginId?: unknown } | null
  const check = validateLoginId(typeof body?.loginId === 'string' ? body.loginId : '')
  if (!check.ok) return Response.json({ error: check.message }, { status: 400 })
  try {
    const user = await createUser(check.loginId)
    if (!user) return Response.json({ error: '이 아이디는 사용할 수 없어요' }, { status: 409 })
    await startSession(user.id)
    return Response.json({ user })
  } catch (error) {
    console.error('[auth api] POST /api/auth/signup', error)
    return Response.json({ error: '아이디를 만들지 못했어요. 잠시 후 다시 시도해 주세요.' }, { status: 500 })
  }
}
