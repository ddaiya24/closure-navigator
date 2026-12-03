import { CommunityError } from '@/lib/community/types'
import { parseUpdateBody, toApiComment, toApiPost, type ApiPost, type ApiPostDetail } from '@/lib/community/db/api'
import { handle, readJson, requireUser } from '@/lib/community/server/apiHandler'
import { deletePost, getPost, incrementViewCount, listComments, updatePost } from '@/lib/community/server/repository'

/**
 * GET    /api/community/posts/[id] → { post, comments } (조회수 1 증가, ?view=0이면 올리지 않음 — 화면이 다시 읽을 때)
 * PATCH  /api/community/posts/[id] { title?, body?, images? | imageUrl? } → 글 (작성자 본인만, 게시판은 바꿀 수 없음)
 * DELETE /api/community/posts/[id] → 204 (소프트 삭제, 작성자 본인만)
 */
type Context = { params: Promise<{ id: string }> }

function notFound(): never {
  throw new CommunityError('게시글을 찾을 수 없습니다. 목록에서 다시 선택해주세요.', 404)
}

export async function GET(request: Request, { params }: Context) {
  return handle(request, async () => {
    const { id } = await params
    const countView = new URL(request.url).searchParams.get('view') !== '0'
    if (countView && !(await incrementViewCount(id))) notFound()
    const [post, comments] = await Promise.all([getPost(id), listComments(id)])
    if (!post) notFound()
    return Response.json({ post: toApiPost(post), comments: comments.map(toApiComment) } satisfies ApiPostDetail)
  })
}

export async function PATCH(request: Request, { params }: Context) {
  return handle(request, async () => {
    const { id } = await params
    const user = await requireUser(request)
    const { changes, category } = parseUpdateBody(await readJson(request))
    if (category !== undefined) {
      const current = await getPost(id)
      if (!current) notFound()
      if (current.category !== category) throw new CommunityError('게시판은 수정할 수 없습니다.', 400)
    }
    return Response.json(toApiPost(await updatePost(id, user.id, changes)) satisfies ApiPost)
  })
}

export async function DELETE(request: Request, { params }: Context) {
  return handle(request, async () => {
    const { id } = await params
    const user = await requireUser(request)
    await deletePost(id, user.id)
    return new Response(null, { status: 204 })
  })
}
