import { parseCreateBody, parseListQuery, toApiPost, type ApiPost, type ApiPostPage } from '@/lib/community/db/api'
import { handle, readJson, requireUser } from '@/lib/community/server/apiHandler'
import { createPost, listPosts } from '@/lib/community/server/repository'

/**
 * GET  /api/community/posts?category=all|sale|buy|qa|free&q=검색어&cursor=&limit= → { posts, nextCursor }
 *      삭제되지 않은 글 최신순, 한 번에 20개. 다음 페이지는 nextCursor를 cursor로 넘긴다
 * POST /api/community/posts { category, title, body, images? | imageUrl?, source?, disposalDraftId? } → 201 글
 *      체험 사용자 필요, 같은 작성자는 10초에 글 1개 (429)
 */
export async function GET(request: Request) {
  return handle(request, async () => {
    const page = await listPosts(parseListQuery(new URL(request.url).searchParams))
    return Response.json({ posts: page.posts.map(toApiPost), nextCursor: page.nextCursor } satisfies ApiPostPage)
  })
}

export async function POST(request: Request) {
  return handle(request, async () => {
    const user = await requireUser(request)
    const post = await createPost(parseCreateBody(await readJson(request), user.id))
    return Response.json(toApiPost(post) satisfies ApiPost, { status: 201 })
  })
}
