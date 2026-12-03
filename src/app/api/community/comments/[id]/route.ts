import { handle, requireUser } from '@/lib/community/server/apiHandler'
import { deleteComment } from '@/lib/community/server/repository'

/** DELETE /api/community/comments/[id] → 204 (소프트 삭제, 작성자 본인만) */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(request, async () => {
    const { id } = await params
    const user = await requireUser(request)
    await deleteComment(id, user.id)
    return new Response(null, { status: 204 })
  })
}
