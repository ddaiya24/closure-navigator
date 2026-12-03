import { describe, expect, it } from 'vitest'
import { CommunityError } from '../types'
import type { PostInput } from '../types'
import { createApiStore, fetchCommunitySession, NETWORK_ERROR_MESSAGE } from '../store/apiStore'
import type { Actor } from '../store/types'

const actor: Actor = { id: 'de000000-0000-4000-8000-00000000000a', name: '체험 사용자 A', demoKey: 'demo-a' }
const input: PostInput = { category: 'qa', title: '질문', body: '본문', images: [] }

interface Call { url: string; method: string; headers: Headers; body: unknown }

/** 가짜 fetch: 부른 내용을 기록하고 정해 둔 응답을 차례로 돌려준다 */
function fakeFetch(...responses: (Response | Error)[]) {
  const calls: Call[] = []
  const fetcher = (async (url: string, init: RequestInit = {}) => {
    calls.push({ url, method: init.method ?? 'GET', headers: new Headers(init.headers), body: init.body ? JSON.parse(String(init.body)) : undefined })
    const next = responses.shift()
    if (!next) throw new Error('응답을 더 준비하지 않았습니다')
    if (next instanceof Error) throw next
    return next
  }) as typeof fetch
  return { fetcher, calls }
}

const json = (value: unknown, status = 200) => Response.json(value, { status })

async function failure(run: Promise<unknown>) {
  try {
    await run
  } catch (error) {
    expect(error).toBeInstanceOf(CommunityError)
    return { message: (error as CommunityError).message, status: (error as CommunityError).status }
  }
  throw new Error('실패하지 않았습니다')
}

describe('apiStore — 요청', () => {
  it('글쓰기: 체험 사용자를 헤더로, 화면 값 그대로 보낸다 (작성자 값은 보내지 않음)', async () => {
    const { fetcher, calls } = fakeFetch(json({ id: 'p1' }, 201))
    await createApiStore(fetcher).createPost(actor, input)
    expect(calls[0]).toMatchObject({ url: '/api/community/posts', method: 'POST', body: { category: 'qa', title: '질문', body: '본문', images: [] } })
    expect(calls[0].headers.get('x-demo-user')).toBe('demo-a')
    expect(calls[0].body).not.toHaveProperty('authorId')
  })

  it('물품 정리 초안이면 source와 disposalDraftId를 함께 보낸다', async () => {
    const { fetcher, calls } = fakeFetch(json({ id: 'p1' }, 201), json({ id: 'p2' }, 201))
    const store = createApiStore(fetcher)
    await store.createPost(actor, { ...input, category: 'sale' }, { source: 'disposal', disposalDraftId: 'item-1' })
    await store.createPost(actor, { ...input, category: 'sale' }, { source: 'disposal', disposalDraftId: null })
    expect(calls[0].body).toMatchObject({ source: 'disposal', disposalDraftId: 'item-1' })
    expect(calls[1].body).toMatchObject({ source: 'disposal' })
    expect(calls[1].body).not.toHaveProperty('disposalDraftId')
  })

  it('사진 주소가 2개 이상이면 서버에 보내지 않고 안내한다 (DB에는 1개만 저장)', async () => {
    const { fetcher, calls } = fakeFetch()
    const result = await failure(createApiStore(fetcher).createPost(actor, { ...input, images: ['https://a.com/1.jpg', 'https://a.com/2.jpg'] }))
    expect(result.message).toContain('1개만')
    expect(calls).toHaveLength(0)
  })

  it('상세: 처음 열 때만 조회수를 올리고, 다시 읽기는 ?view=0', async () => {
    const detail = { post: { id: 'p1' }, comments: [] }
    const { fetcher, calls } = fakeFetch(json(detail), json(detail))
    const store = createApiStore(fetcher)
    await store.getPost('p1', { countView: true })
    await store.getPost('p1')
    expect(calls.map((call) => call.url)).toEqual(['/api/community/posts/p1', '/api/community/posts/p1?view=0'])
  })

  it('목록: 다음 쪽이 없을 때까지 이어 받고, 검색어·게시판을 넘긴다', async () => {
    const { fetcher, calls } = fakeFetch(json({ posts: [{ id: '1' }], nextCursor: 'c1' }), json({ posts: [{ id: '2' }], nextCursor: null }))
    const posts = await createApiStore(fetcher).listPosts('qa', ' 냉장고 ')
    expect(posts.map((post) => post.id)).toEqual(['1', '2'])
    expect(new URL(calls[0].url, 'http://x').searchParams.get('q')).toBe('냉장고')
    expect(new URL(calls[0].url, 'http://x').searchParams.get('category')).toBe('qa')
    expect(new URL(calls[1].url, 'http://x').searchParams.get('cursor')).toBe('c1')
  })

  it('거래 마감은 status done, 댓글은 { body }', async () => {
    const { fetcher, calls } = fakeFetch(json({ id: 'p1' }), json({ id: 'c1' }, 201))
    const store = createApiStore(fetcher)
    await store.closePost(actor, 'p1')
    await store.createComment(actor, 'p1', '얼마인가요?')
    expect(calls[0]).toMatchObject({ url: '/api/community/posts/p1/status', method: 'PATCH', body: { status: 'done' } })
    expect(calls[1]).toMatchObject({ url: '/api/community/posts/p1/comments', method: 'POST', body: { body: '얼마인가요?' } })
  })
})

describe('apiStore — 오류 안내', () => {
  it('400·403·404·429는 서버가 준 이유 그대로', async () => {
    for (const status of [400, 403, 404, 429]) {
      const { fetcher } = fakeFetch(json({ error: `이유 ${status}` }, status))
      expect(await failure(createApiStore(fetcher).createPost(actor, input))).toEqual({ message: `이유 ${status}`, status })
    }
  })

  it('서버 오류(5xx)는 동작별 안내 문장 (서버 내부 내용은 보이지 않음)', async () => {
    const { fetcher } = fakeFetch(json({ error: 'connection refused at db.neon.tech' }, 500))
    expect(await failure(createApiStore(fetcher).createPost(actor, input))).toEqual({ message: '글을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.', status: 500 })
  })

  it('JSON이 아닌 응답도 동작별 안내', async () => {
    const { fetcher } = fakeFetch(new Response('<html>Bad Gateway</html>', { status: 502 }))
    expect((await failure(createApiStore(fetcher).createComment(actor, 'p1', 'x'))).message).toBe('댓글을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.')
  })

  it('네트워크 오류는 연결 확인 안내', async () => {
    const { fetcher } = fakeFetch(new TypeError('Failed to fetch'))
    expect(await failure(createApiStore(fetcher).listPosts('all', ''))).toEqual({ message: NETWORK_ERROR_MESSAGE, status: 0 })
  })

  it('204(삭제 성공)는 본문 없이 끝난다', async () => {
    const { fetcher } = fakeFetch(new Response(null, { status: 204 }))
    await expect(createApiStore(fetcher).deletePost(actor, 'p1')).resolves.toBeUndefined()
  })
})

describe('fetchCommunitySession', () => {
  it('체험 사용자를 헤더로 보내고 모드를 돌려받는다', async () => {
    const { fetcher, calls } = fakeFetch(json({ mode: 'db', user: { id: actor.id, name: actor.name } }), json({ mode: 'local' }))
    expect(await fetchCommunitySession('demo-a', fetcher)).toEqual({ mode: 'db', user: { id: actor.id, name: actor.name } })
    expect(calls[0].headers.get('x-demo-user')).toBe('demo-a')
    expect(await fetchCommunitySession(null, fetcher)).toEqual({ mode: 'local' })
    expect(calls[1].headers.get('x-demo-user')).toBeNull()
  })
})
