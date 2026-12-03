import type { Category, Comment, Post, PostInput } from '../types'
import type { DbCategory, DbComment, DbPost, PostSource, TradeStatus } from './schema'
import { isDbCategory, isTradeStatus, isUuid } from './validation'

/**
 * 형식 변환 (순수 함수, 2026-12-03). 화면 타입(../types.ts)은 그대로 두고 여기서 맞춘다.
 *
 * | 화면 (Post)               | DB (posts)                          |
 * | category 'qa'            | category 'qna'                      |
 * | status 'open'            | trade_status 'open' 또는 'reserved'  |
 * | status 'closed'          | trade_status 'done'                 |
 * | images: string[] (최대 6) | image_url 하나 (첫 장만 저장)          |
 * | author { id, name }      | author_id + users.nickname          |
 * | createdAt (camelCase)    | created_at (snake_case)             |
 */

// ── 게시판 · 거래 상태 ──

export function toDbCategory(category: Category): DbCategory {
  return category === 'qa' ? 'qna' : category
}

export function toUiCategory(category: DbCategory): Category {
  return category === 'qna' ? 'qa' : category
}

/** 화면에는 '예약 중'이 없어 reserved도 '거래 중'(open)으로 보인다 */
export function toUiStatus(status: TradeStatus | null): Post['status'] {
  if (status === null) return null
  return status === 'done' ? 'closed' : 'open'
}

export function toDbTradeStatus(status: NonNullable<Post['status']>): TradeStatus {
  return status === 'closed' ? 'done' : 'open'
}

// ── 사진 ──

/** DB에는 사진 주소가 하나뿐이라 첫 장만 쓴다 */
export function toDbImageUrl(images: readonly string[]): string | null {
  return images[0] ?? null
}

export function toUiImages(imageUrl: string | null): string[] {
  return imageUrl ? [imageUrl] : []
}

// ── 화면 ↔ DB 객체 ──

export function toUiPost(post: DbPost): Post {
  return {
    id: post.id,
    category: toUiCategory(post.category),
    title: post.title,
    body: post.body,
    images: toUiImages(post.imageUrl),
    author: { id: post.authorId, name: post.authorNickname },
    status: toUiStatus(post.tradeStatus),
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  }
}

export function toUiComment(comment: DbComment): Comment {
  return {
    id: comment.id,
    postId: comment.postId,
    author: { id: comment.authorId, name: comment.authorNickname },
    body: comment.body,
    createdAt: comment.createdAt,
  }
}

/** 화면 글쓰기 입력 → DB 글 만들기 입력 (작성자·출처는 서버가 정한다) */
export function toDbCreateInput(
  input: PostInput,
  authorId: string,
  origin: { source?: PostSource; disposalDraftId?: string | null } = {},
) {
  return {
    authorId,
    category: toDbCategory(input.category),
    title: input.title,
    body: input.body,
    imageUrl: toDbImageUrl(input.images),
    source: origin.source ?? 'manual',
    disposalDraftId: origin.disposalDraftId ?? null,
  }
}

/** 화면 수정 입력 → DB 수정 값 (게시판은 바꾸지 않는다) */
export function toDbUpdateInput(input: Pick<PostInput, 'title' | 'body' | 'images'>) {
  return { title: input.title, body: input.body, imageUrl: toDbImageUrl(input.images) }
}

// ── DB 행(snake_case) → DB 객체(camelCase) ──

type Row = Record<string, unknown>

/** timestamptz는 드라이버가 Date로 줄 수도, 문자열로 줄 수도 있다 → ISO 문자열 */
export function toIso(value: unknown): string {
  const date = value instanceof Date ? value : new Date(String(value))
  if (!Number.isFinite(date.getTime())) throw new Error(`날짜 값을 읽을 수 없습니다: ${String(value)}`)
  return date.toISOString()
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : String(value ?? '')
}

function strOrNull(value: unknown): string | null {
  return value === null || value === undefined ? null : str(value)
}

function int(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : 0
}

export function rowToDbPost(row: Row): DbPost {
  const category = row.category
  const tradeStatus = row.trade_status ?? null
  if (!isDbCategory(category)) throw new Error(`알 수 없는 게시판 값: ${String(category)}`)
  if (tradeStatus !== null && !isTradeStatus(tradeStatus)) throw new Error(`알 수 없는 거래 상태: ${String(tradeStatus)}`)
  return {
    id: str(row.id),
    authorId: str(row.author_id),
    authorNickname: str(row.author_nickname),
    category,
    title: str(row.title),
    body: str(row.body),
    imageUrl: strOrNull(row.image_url),
    tradeStatus,
    source: row.source === 'disposal' ? 'disposal' : 'manual',
    disposalDraftId: strOrNull(row.disposal_draft_id),
    viewCount: int(row.view_count),
    commentCount: int(row.comment_count),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  }
}

export function rowToDbComment(row: Row): DbComment {
  return {
    id: str(row.id),
    postId: str(row.post_id),
    authorId: str(row.author_id),
    authorNickname: str(row.author_nickname),
    body: str(row.body),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  }
}

// ── 목록 커서 ──

/**
 * 다음 페이지 위치 = 마지막 글의 (created_at, id). created_at은 마이크로초까지 있어
 * JS Date(밀리초)로 바꾸면 같은 시각 글을 건너뛸 수 있으므로 DB가 준 문자열 그대로 담는다.
 */
export function encodeCursor(createdAtText: string, id: string): string {
  return Buffer.from(JSON.stringify([createdAtText, id]), 'utf8').toString('base64url')
}

/** 형식이 틀린 커서는 null (처음부터 보여 준다) */
export function decodeCursor(cursor: string | null | undefined): { createdAt: string; id: string } | null {
  if (!cursor) return null
  try {
    const value: unknown = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'))
    if (!Array.isArray(value) || value.length !== 2) return null
    const [createdAt, id] = value
    if (typeof createdAt !== 'string' || !Number.isFinite(Date.parse(createdAt)) || !isUuid(id)) return null
    return { createdAt, id }
  } catch {
    return null
  }
}
