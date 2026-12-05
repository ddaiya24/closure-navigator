import type { AuthSession } from '@/lib/auth'
import { getSessionUser } from '@/lib/auth/server/session'
import { isDbConfigured } from '@/lib/shared/db/client'

/** GET /api/auth/session → { available, user } (2026-12-05) */
export async function GET() {
  if (!isDbConfigured()) return Response.json({ available: false, user: null } satisfies AuthSession)
  try {
    return Response.json({ available: true, user: await getSessionUser() } satisfies AuthSession)
  } catch (error) {
    console.error('[auth api] GET /api/auth/session', error)
    return Response.json({ error: '로그인 상태를 확인하지 못했어요. 잠시 후 새로고침해 주세요.' }, { status: 500 })
  }
}
