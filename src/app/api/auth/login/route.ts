import { validateLoginId } from '@/lib/auth'
import { findUserByLoginId, getAccountData } from '@/lib/auth/server/repository'
import { startSession } from '@/lib/auth/server/session'
import { isDbConfigured } from '@/lib/shared/db/client'

/**
 * POST /api/auth/login { loginId } → 로그인하고 계정에 저장된 값을 함께 돌려준다 (2026-12-05)
 * ⚠️ 비밀번호 없이 아이디만 확인한다 (체험용, 사용자 결정). 실제 서비스에서는 비밀번호나 다른 인증을 더해야 한다.
 */
export async function POST(request: Request) {
  if (!isDbConfigured()) return Response.json({ error: '지금은 로그인할 수 없어요. 관리자에게 서버 DB 설정을 확인해 달라고 해 주세요.' }, { status: 503 })
  const body = (await request.json().catch(() => null)) as { loginId?: unknown } | null
  const raw = typeof body?.loginId === 'string' ? body.loginId : ''
  if (!raw.trim()) return Response.json({ error: '아이디를 입력해 주세요.' }, { status: 400 })
  const check = validateLoginId(raw)
  try {
    const user = check.ok ? await findUserByLoginId(check.loginId) : null
    if (!user) return Response.json({ error: '등록되지 않은 아이디예요. 아이디를 확인하거나 회원가입을 해 주세요.' }, { status: 404 })
    await startSession(user.id)
    return Response.json({ user, data: await getAccountData(user.id) })
  } catch (error) {
    console.error('[auth api] POST /api/auth/login', error)
    return Response.json({ error: '로그인하지 못했어요. 잠시 후 다시 시도해 주세요.' }, { status: 500 })
  }
}
