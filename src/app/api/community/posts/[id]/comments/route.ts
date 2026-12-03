import { CommunityError } from '@/lib/community/types'
import { parseCommentBody, toApiComment, type ApiComment } from '@/lib/community/db/api'
import { handle, readJson, requireUser } from '@/lib/community/server/apiHandler'
import { createComment, getPost, listComments } from '@/lib/community/server/repository'

/**
 * GET  /api/community/posts/[id]/comments → 댓글 배열 (오래된 순)
 * POST /api/community/posts/[id]/comments { body } → 201 댓글 (체험 사용자 필요)
 */
type Context = { params: Promise<{ id: string }> }

export async function GET(request: Request, { params }: Context) {
  return handle(request, async () => {
    const { id } = await params
    if (!(await getPost(id))) throw new CommunityError('게시글을 찾을 수 없습니다. 목록에서 다시 선택해주세요.', 404)
    return Response.json((await listComments(id)).map(toApiComment) satisfies ApiComment[])
  })
}

export async function POST(request: Request, { params }: Context) {
  return handle(request, async () => {
    const { id } = await params
    const user = await requireUser(request)
    const comment = await createComment({ postId: id, authorId: user.id, body: parseCommentBody(await readJson(request)) })
    return Response.json(toApiComment(comment) satisfies ApiComment, { status: 201 })
  })
}
