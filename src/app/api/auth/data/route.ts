import { AccountDataError, getAccountData, updateAccountData } from '@/lib/auth/server/repository'
import { getSessionUser } from '@/lib/auth/server/session'

/**
 * 계정에 저장한 브라우저 저장값 (2026-12-05). 로그인한 사용자 자신의 값만 읽고 쓴다 (사용자는 쿠키 세션으로만 정한다).
 * GET → { data: { 키: 값 } }
 * PUT { changes: { 키: 값 | null } } → { ok: true } (null이면 지움)
 */
const unauthorized = () => Response.json({ error: '로그인이 필요해요. 다시 로그인해 주세요.' }, { status: 401 })

export async function GET() {
  try {
    const user = await getSessionUser()
    if (!user) return unauthorized()
    return Response.json({ data: await getAccountData(user.id) })
  } catch (error) {
    console.error('[auth api] GET /api/auth/data', error)
    return Response.json({ error: '저장된 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.' }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getSessionUser()
    if (!user) return unauthorized()
    const body = (await request.json().catch(() => null)) as { changes?: unknown } | null
    const changes = body?.changes
    if (typeof changes !== 'object' || changes === null || Array.isArray(changes))
      return Response.json({ error: '저장할 값의 형식이 맞지 않아요.' }, { status: 400 })
    await updateAccountData(user.id, changes as Record<string, string | null>)
    return Response.json({ ok: true })
  } catch (error) {
    if (error instanceof AccountDataError) return Response.json({ error: error.message }, { status: 400 })
    console.error('[auth api] PUT /api/auth/data', error)
    return Response.json({ error: '정보를 계정에 저장하지 못했어요. 잠시 후 다시 시도해 주세요.' }, { status: 500 })
  }
}
