import { DEMO_USER_HEADER } from '../demoUsers'
import { CommunityError } from '../types'
import type { Comment, Post, PostInput } from '../types'
import { LIMITS } from '../db/schema'
import type { Actor, CommunitySession, CommunityStore, PostDetailData, PostOrigin } from './types'

/**
 * DB 모드 저장소 — 서버 API(/api/community/*)를 부른다 (2026-12-03).
 * - 체험 사용자는 x-demo-user 헤더로 보낸다 (서버의 getCurrentUser가 작성자를 정한다)
 * - 오류 문장: 400·401·403·404·429는 서버가 준 이유 그대로, 서버 오류(5xx)는 동작별 안내, 네트워크 오류는 연결 확인 안내
 * - 글·댓글을 바꾸면 구독자에게 알리고, 창으로 돌아오면(focus) 다시 읽게 알린다 (다른 사용자의 글 반영)
 */

const BASE = '/api/community'
export const NETWORK_ERROR_MESSAGE = '인터넷 연결이 불안정해요. 연결을 확인한 뒤 다시 시도해 주세요.'
/** 목록은 화면이 한 번에 다 보여 주므로 50개씩 최대 10쪽까지 이어 받는다 */
const LIST_PAGE_SIZE = 50
const LIST_MAX_PAGES = 10
/** DB에는 사진 주소가 하나뿐 (posts.image_url) */
const LIMITS_IMAGES = 1

type Fetch = typeof fetch

async function call<T>(fetcher: Fetch, path: string, init: RequestInit & { actor?: Actor | null }, failMessage: string): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.actor?.demoKey) headers.set(DEMO_USER_HEADER, init.actor.demoKey)
  if (init.body !== undefined) headers.set('content-type', 'application/json')
  let response: Response
  try {
    response = await fetcher(path, { ...init, headers, cache: 'no-store' })
  } catch {
    throw new CommunityError(NETWORK_ERROR_MESSAGE, 0)
  }
  if (response.status === 204) return undefined as T
  let data: unknown = null
  try {
    data = await response.json()
  } catch {
    data = null
  }
  if (!response.ok) {
    const reason = data && typeof data === 'object' && typeof (data as { error?: unknown }).error === 'string' ? (data as { error: string }).error : ''
    throw new CommunityError(response.status >= 500 || !reason ? failMessage : reason, response.status)
  }
  return data as T
}

/** 화면의 체험 사용자 값으로 지금 모드와 사용자(DB 모드면 users.id)를 서버에 묻는다 */
export async function fetchCommunitySession(demoKey: string | null, fetcher: Fetch = fetch): Promise<CommunitySession> {
  const headers: HeadersInit = demoKey ? { [DEMO_USER_HEADER]: demoKey } : {}
  return call<CommunitySession>(fetcher, `${BASE}/session`, { headers }, '커뮤니티에 연결하지 못했어요. 잠시 후 새로고침해 주세요.')
}

export function createApiStore(fetcher: Fetch = fetch): CommunityStore {
  const listeners = new Set<() => void>()
  const notify = () => listeners.forEach((fn) => fn())

  function body(input: PostInput) {
    if (input.images.length > LIMITS_IMAGES) throw new CommunityError('사진 주소는 1개만 저장할 수 있어요. 첫 번째 주소만 남겨 주세요.', 400)
    return JSON.stringify({ category: input.category, title: input.title, body: input.body, images: input.images })
  }

  return {
    mode: 'db',
    limits: { bodyMax: LIMITS.bodyMax, commentMax: LIMITS.commentMax, imagesMax: LIMITS_IMAGES },

    async listPosts(category, query) {
      const posts: Post[] = []
      let cursor: string | null = null
      for (let page = 0; page < LIST_MAX_PAGES; page++) {
        const params = new URLSearchParams({ category, limit: String(LIST_PAGE_SIZE) })
        if (query.trim()) params.set('q', query.trim())
        if (cursor) params.set('cursor', cursor)
        const result: { posts: Post[]; nextCursor: string | null } = await call(fetcher, `${BASE}/posts?${params}`, {}, '글 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.')
        posts.push(...result.posts)
        cursor = result.nextCursor
        if (!cursor) break
      }
      return posts
    },

    getPost(id, { countView = false } = {}) {
      const query = countView ? '' : '?view=0'
      return call<PostDetailData>(fetcher, `${BASE}/posts/${encodeURIComponent(id)}${query}`, {}, '글을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.')
    },

    async createPost(actor, input, origin?: PostOrigin) {
      const payload = JSON.parse(body(input)) as Record<string, unknown>
      if (origin) Object.assign(payload, { source: origin.source, ...(origin.disposalDraftId ? { disposalDraftId: origin.disposalDraftId } : {}) })
      const post = await call<Post>(fetcher, `${BASE}/posts`, { method: 'POST', actor, body: JSON.stringify(payload) }, '글을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.')
      notify()
      return post
    },

    async updatePost(actor, id, input) {
      const post = await call<Post>(fetcher, `${BASE}/posts/${encodeURIComponent(id)}`, { method: 'PATCH', actor, body: body(input) }, '글을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.')
      notify()
      return post
    },

    async deletePost(actor, id) {
      await call<void>(fetcher, `${BASE}/posts/${encodeURIComponent(id)}`, { method: 'DELETE', actor }, '글을 삭제하지 못했어요. 잠시 후 다시 시도해 주세요.')
      notify()
    },

    async closePost(actor, id) {
      const post = await call<Post>(fetcher, `${BASE}/posts/${encodeURIComponent(id)}/status`, { method: 'PATCH', actor, body: JSON.stringify({ status: 'done' }) }, '거래 상태를 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.')
      notify()
      return post
    },

    async createComment(actor, postId, text) {
      const comment = await call<Comment>(fetcher, `${BASE}/posts/${encodeURIComponent(postId)}/comments`, { method: 'POST', actor, body: JSON.stringify({ body: text }) }, '댓글을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.')
      notify()
      return comment
    },

    subscribe(onChange) {
      listeners.add(onChange)
      const onVisible = () => {
        if (document.visibilityState === 'visible') onChange()
      }
      window.addEventListener('focus', onChange)
      document.addEventListener('visibilitychange', onVisible)
      return () => {
        listeners.delete(onChange)
        window.removeEventListener('focus', onChange)
        document.removeEventListener('visibilitychange', onVisible)
      }
    },

    storageWarning: () => '',
  }
}
