import { endSession } from '@/lib/auth/server/session'

/** POST /api/auth/logout → 세션과 쿠키를 지운다 (2026-12-05) */
export async function POST() {
  try {
    await endSession()
    return Response.json({ ok: true })
  } catch (error) {
    console.error('[auth api] POST /api/auth/logout', error)
    return Response.json({ error: '로그아웃하지 못했어요. 잠시 후 다시 시도해 주세요.' }, { status: 500 })
  }
}
