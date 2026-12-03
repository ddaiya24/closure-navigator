import { parseStatusBody, toApiPost, type ApiPost } from '@/lib/community/db/api'
import { handle, readJson, requireUser } from '@/lib/community/server/apiHandler'
import { updateTradeStatus } from '@/lib/community/server/repository'

/** PATCH /api/community/posts/[id]/status { status: 'open' | 'reserved' | 'done' | 'closed' } → 글 (판매·구매 글, 작성자 본인만) */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params
    const user = await requireUser(request)
    const post = await updateTradeStatus(id, user.id, parseStatusBody(await readJson(request)))
    return Response.json(toApiPost(post) satisfies ApiPost)
  })
}
