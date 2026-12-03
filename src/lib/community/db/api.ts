import type { Comment, Post } from '../types'
import { toDbTradeStatus, toUiComment, toUiPost } from './mappers'
import type { DbComment, DbPost, ListPostsOptions, PostSource, TradeStatus } from './schema'
import { CommunityValidationError, isTradeStatus, type ValidationIssue } from './validation'

/**
 * 커뮤니티 API(/api/community/*)의 요청·응답 형식 (순수 함수, 2026-12-03).
 * 응답은 화면 타입(Post, Comment) 그대로 + 화면 타입에 없는 값(거래 상태 원래 값, 조회수, 댓글 수, 출처)을 덧붙인다.
 * 요청은 화면 값('qa', images 배열, 'closed')과 DB 값('qna', imageUrl, 'done')을 모두 받는다.
 */

export interface ApiPost extends Post {
  /** DB 거래 상태 그대로 ('reserved' 포함). 화면용 status는 reserved도 'open' */
  tradeStatus: TradeStatus | null
  viewCount: number
  commentCount: number
  source: PostSource
}

export type ApiComment = Comment

export interface ApiPostPage {
  posts: ApiPost[]
  nextCursor: string | null
}

export interface ApiPostDetail {
  post: ApiPost
  comments: ApiComment[]
}

export function toApiPost(post: DbPost): ApiPost {
  return { ...toUiPost(post), tradeStatus: post.tradeStatus, viewCount: post.viewCount, commentCount: post.commentCount, source: post.source }
}

export function toApiComment(comment: DbComment): ApiComment {
  return toUiComment(comment)
}

type Body = Record<string, unknown>

function asBody(value: unknown): Body {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new CommunityValidationError([{ field: 'body', message: '요청 내용이 JSON 객체가 아닙니다.' }])
  return value as Body
}

/** 화면 게시판 값 'qa'는 DB 값 'qna'로. 나머지는 저장 함수가 검증한다 */
function category(value: unknown): unknown {
  return value === 'qa' ? 'qna' : value
}

/**
 * 사진: imageUrl(하나) 또는 images(배열, 화면 형식). DB에는 한 장만 저장하므로 배열이면 첫 장을 쓴다.
 * 두 장째부터는 저장되지 않는다 — 화면에서 사진을 여러 장 받으려면 테이블을 바꿔야 한다
 */
function image(body: Body, issues: ValidationIssue[]): { imageUrl?: unknown } {
  if (body.imageUrl !== undefined) return { imageUrl: body.imageUrl }
  if (body.images === undefined) return {}
  if (!Array.isArray(body.images) || body.images.some((url) => typeof url !== 'string')) {
    issues.push({ field: 'images', message: '사진은 주소 문자열 배열로 보내주세요.' })
    return {}
  }
  return { imageUrl: body.images[0] ?? null }
}

/** GET /api/community/posts?category=&q=&cursor=&limit= */
export function parseListQuery(params: URLSearchParams): ListPostsOptions {
  const raw = params.get('category')
  const limit = params.get('limit')
  return {
    category: !raw || raw === 'all' ? undefined : (category(raw) as ListPostsOptions['category']),
    search: params.get('q') ?? undefined,
    cursor: params.get('cursor') || null,
    limit: limit === null || limit === '' ? undefined : Number(limit),
  }
}

/** POST /api/community/posts 본문 → createPost 입력 (작성자는 서버가 정한다. 본문의 authorId는 무시) */
export function parseCreateBody(value: unknown, authorId: string): Record<string, unknown> {
  const body = asBody(value)
  const issues: ValidationIssue[] = []
  const photo = image(body, issues)
  if (issues.length) throw new CommunityValidationError(issues)
  return {
    authorId,
    category: category(body.category),
    title: body.title,
    body: body.body,
    ...photo,
    ...(body.source !== undefined ? { source: body.source } : {}),
    ...(body.disposalDraftId !== undefined ? { disposalDraftId: body.disposalDraftId } : {}),
  }
}

/**
 * PATCH /api/community/posts/[id] 본문 → updatePost 변경 값.
 * 화면 수정 화면은 게시판 값도 함께 보내므로 category는 따로 돌려주고(바뀌었는지는 라우트가 확인) 변경 값에서는 뺀다
 */
export function parseUpdateBody(value: unknown): { changes: Record<string, unknown>; category: unknown } {
  const body = asBody(value)
  const issues: ValidationIssue[] = []
  const photo = image(body, issues)
  if (issues.length) throw new CommunityValidationError(issues)
  const changes: Record<string, unknown> = { ...photo }
  if (body.title !== undefined) changes.title = body.title
  if (body.body !== undefined) changes.body = body.body
  return { changes, category: body.category === undefined ? undefined : category(body.category) }
}

/** PATCH /api/community/posts/[id]/status 본문 { status } — 'open' · 'reserved' · 'done', 화면 값 'closed'는 'done' */
export function parseStatusBody(value: unknown): TradeStatus {
  const status = asBody(value).status
  if (status === 'closed') return toDbTradeStatus('closed')
  if (isTradeStatus(status)) return status
  throw new CommunityValidationError([{ field: 'status', message: "거래 상태는 open, reserved, done(또는 closed) 중 하나여야 합니다." }])
}

/** POST /api/community/posts/[id]/comments 본문 { body } */
export function parseCommentBody(value: unknown): unknown {
  return asBody(value).body
}
