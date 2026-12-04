import { validateLoginId } from '@/lib/auth'
import { isLoginIdTaken } from '@/lib/auth/server/repository'
import { isDbConfigured } from '@/lib/shared/db/client'

/**
 * GET /api/auth/check-id?id=… → 회원가입 아이디 확인 (2026-12-05)
 * { available: true, message: '사용 가능' } | { available: false, message }
 */
export async function GET(request: Request) {
  if (!isDbConfigured()) return Response.json({ error: '지금은 회원가입을 할 수 없어요. 관리자에게 서버 DB 설정을 확인해 달라고 해 주세요.' }, { status: 503 })
  const check = validateLoginId(new URL(request.url).searchParams.get('id') ?? '')
  if (!check.ok) return Response.json({ available: false, message: check.message })
  try {
    const taken = await isLoginIdTaken(check.loginId)
    return Response.json(taken ? { available: false, message: '이 아이디는 사용할 수 없어요' } : { available: true, message: '사용 가능' })
  } catch (error) {
    console.error('[auth api] GET /api/auth/check-id', error)
    return Response.json({ error: '아이디를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.' }, { status: 500 })
  }
}
