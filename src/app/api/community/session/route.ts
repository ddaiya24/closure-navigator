import type { CommunitySession } from '@/lib/community/store/types'
import { getCurrentUser } from '@/lib/community/server/currentUser'
import { isDbConfigured } from '@/lib/shared/db/client'

/**
 * GET /api/community/session → 화면이 쓸 저장소 모드와 지금 사용자
 * - DATABASE_URL이 없으면 { mode: 'local' } (오류가 아니다 — 화면은 로컬 체험 모드로 동작)
 * - 있으면 { mode: 'db', user } — user는 x-demo-user 헤더의 체험 사용자(users.id, 닉네임), 없으면 null
 */
export async function GET(request: Request) {
  if (!isDbConfigured()) return Response.json({ mode: 'local' } satisfies CommunitySession)
  try {
    const user = await getCurrentUser(request)
    return Response.json({ mode: 'db', user } satisfies CommunitySession)
  } catch (error) {
    console.error('[community api] GET /api/community/session', error)
    return Response.json({ error: '커뮤니티에 연결하지 못했어요. 잠시 후 새로고침해 주세요.' }, { status: 500 })
  }
}
