import 'server-only'
import { requireDb, type Sql } from '@/lib/shared/db/client'
import { CommunityError } from '../types'
import { decodeCursor, encodeCursor, rowToDbComment, rowToDbPost } from '../db/mappers'
import { LIMITS, TRADE_CATEGORIES, type DbComment, type DbPost, type ListPostsOptions, type PostPage, type TradeStatus } from '../db/schema'
import {
  isUuid,
  normalizeListOptions,
  toIlikePattern,
  validateCreateComment,
  validateCreatePost,
  validateTradeStatus,
  validateUpdatePost,
} from '../db/validation'

/**
 * 커뮤니티 DB 읽기·쓰기 (Neon, 서버 전용, 2026-12-03).
 * - 모든 값은 $1, $2 … 매개변수로 넣는다. SQL 문자열에 붙이는 것은 코드에 적힌 고정 조각뿐이다
 * - 삭제는 deleted_at에 시각을 넣는 소프트 삭제. 조회는 deleted_at is null인 것만
 * - 글을 지우면 그 글의 댓글은 그대로 두고 화면에서만 숨긴다 (listComments가 글 삭제 여부도 본다)
 * - 수정·삭제는 작성자 본인만: 아니면 403, 글이 없거나 삭제됐으면 404 (CommunityError.status)
 * - updated_at은 DB 트리거(trg_posts_updated_at, trg_comments_updated_at)가 채운다
 * - DB 값 형식(qna, done …)으로 주고받는다. 화면 형식으로 바꾸려면 ../db/mappers.ts
 */

const POST_COLUMNS = `
  p.id, p.author_id, u.nickname as author_nickname, p.category, p.title, p.body, p.image_url,
  p.trade_status, p.source, p.disposal_draft_id, p.view_count, p.created_at, p.updated_at`

/** 커서용 created_at: 마이크로초까지 그대로, JS와 Postgres 둘 다 읽을 수 있는 ISO 문자열 */
const CURSOR_TS = `to_char(p.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as cursor_ts`

const COMMENT_COUNT = `(select count(*)::int from comments c where c.post_id = p.id and c.deleted_at is null) as comment_count`

type Row = Record<string, unknown>

async function query(sql: Sql, text: string, params: unknown[] = []): Promise<Row[]> {
  return (await sql.query(text, params)) as Row[]
}

function notFound(): never {
  throw new CommunityError('게시글을 찾을 수 없습니다.', 404)
}

/** 바꾸기에 실패했을 때 이유 찾기: 없음(404) / 남의 글(403) */
async function explainPostFailure(sql: Sql, id: string, authorId: string): Promise<Row> {
  const [row] = await query(sql, 'select author_id, category from posts where id = $1 and deleted_at is null', [id])
  if (!row) notFound()
  if (row.author_id !== authorId) throw new CommunityError('작성자만 변경할 수 있습니다.', 403)
  return row
}

function requireUuid(id: string, message: string) {
  if (!isUuid(id)) throw new CommunityError(message, 404)
}

function requireAuthor(authorId: string) {
  if (!isUuid(authorId)) throw new CommunityError('로그인이 필요합니다.', 401)
}

/** 작성자(users)나 글(posts)이 없어 외래 키 제약(23503)에 걸리면 사용자에게 보일 오류로 바꾼다 */
async function withForeignKeyCheck<T>(run: () => Promise<T>, message: string): Promise<T> {
  try {
    return await run()
  } catch (error) {
    if ((error as { code?: unknown }).code === '23503') throw new CommunityError(message, 400)
    throw error
  }
}

// ── 글 ──

/** 삭제되지 않은 글을 최신순으로 (작성자 닉네임·댓글 개수 포함). 한 번에 limit개(기본 20), 커서 방식 */
export async function listPosts(options: ListPostsOptions = {}): Promise<PostPage> {
  const sql = requireDb()
  const { category, search, limit, cursor } = normalizeListOptions(options)
  const where = ['p.deleted_at is null']
  const params: unknown[] = []
  const param = (value: unknown) => {
    params.push(value)
    return `$${params.length}`
  }
  if (category) where.push(`p.category = ${param(category)}`)
  if (search) {
    const pattern = param(toIlikePattern(search))
    where.push(`(p.title ilike ${pattern} escape '\\' or p.body ilike ${pattern} escape '\\')`)
  }
  const after = decodeCursor(cursor)
  if (after) where.push(`(p.created_at, p.id) < (${param(after.createdAt)}::timestamptz, ${param(after.id)}::uuid)`)
  const rows = await query(
    sql,
    `select ${POST_COLUMNS}, ${COMMENT_COUNT}, ${CURSOR_TS}
     from posts p join users u on u.id = p.author_id
     where ${where.join(' and ')}
     order by p.created_at desc, p.id desc
     limit ${param(limit + 1)}`,
    params,
  )
  const page = rows.slice(0, limit)
  const last = page.at(-1)
  return {
    posts: page.map(rowToDbPost),
    nextCursor: rows.length > limit && last ? encodeCursor(String(last.cursor_ts), String(last.id)) : null,
  }
}

/** 글 하나 (작성자 닉네임·댓글 개수 포함). 없거나 삭제된 글이면 null */
export async function getPost(id: string): Promise<DbPost | null> {
  if (!isUuid(id)) return null
  const sql = requireDb()
  const [row] = await query(
    sql,
    `select ${POST_COLUMNS}, ${COMMENT_COUNT}
     from posts p join users u on u.id = p.author_id
     where p.id = $1 and p.deleted_at is null`,
    [id],
  )
  return row ? rowToDbPost(row) : null
}

/** 글을 너무 자주 올릴 때 (429). retryAfterSeconds 뒤에 다시 올릴 수 있다 */
export class PostRateLimitError extends CommunityError {
  retryAfterSeconds: number
  constructor(retryAfterSeconds: number) {
    super(`글은 ${LIMITS.postIntervalSeconds}초에 1개까지 올릴 수 있어요. ${retryAfterSeconds}초 뒤에 다시 등록해주세요.`, 429)
    this.name = 'PostRateLimitError'
    this.retryAfterSeconds = retryAfterSeconds
  }
}

/**
 * 새 글. 판매·구매 글은 trade_status 'open', Q&A·자유 글은 null.
 * 같은 작성자가 최근 intervalSeconds(기본 10초) 안에 글을 올렸으면(삭제한 글 포함) 넣지 않고 PostRateLimitError.
 * 확인과 저장을 한 문장으로 해서 서버 인스턴스가 여러 개여도 같은 기준(DB 시각)으로 막는다.
 * 같은 순간에 들어온 두 요청이 둘 다 통과할 수는 있다 (간단한 도배 방지용)
 */
export async function createPost(input: unknown, { intervalSeconds = LIMITS.postIntervalSeconds }: { intervalSeconds?: number } = {}): Promise<DbPost> {
  const data = validateCreatePost(input)
  const sql = requireDb()
  const tradeStatus = (TRADE_CATEGORIES as readonly string[]).includes(data.category) ? 'open' : null
  const [row] = await withForeignKeyCheck(() => query(
    sql,
    `with p as (
       insert into posts (author_id, category, title, body, image_url, trade_status, source, disposal_draft_id)
       select $1::uuid, $2, $3, $4, $5, $6, $7, $8
       where not exists (
         select 1 from posts where author_id = $1::uuid and created_at > now() - make_interval(secs => $9::double precision)
       )
       returning *
     )
     select ${POST_COLUMNS}, 0 as comment_count from p join users u on u.id = p.author_id`,
    [data.authorId, data.category, data.title, data.body, data.imageUrl, tradeStatus, data.source, data.disposalDraftId, intervalSeconds],
  ), '작성자 정보를 찾을 수 없습니다.')
  if (row) return rowToDbPost(row)
  const [wait] = await query(
    sql,
    `select ceil(extract(epoch from (max(created_at) + make_interval(secs => $2::double precision) - now())))::int as seconds
     from posts where author_id = $1::uuid`,
    [data.authorId, intervalSeconds],
  )
  throw new PostRateLimitError(Math.max(1, Number(wait?.seconds) || 1))
}

/** 제목·본문·사진 주소 수정. 작성자 본인 글만 */
export async function updatePost(id: string, authorId: string, changes: unknown): Promise<DbPost> {
  requireAuthor(authorId)
  requireUuid(id, '게시글을 찾을 수 없습니다.')
  const data = validateUpdatePost(changes)
  const sql = requireDb()
  const params: unknown[] = [id, authorId]
  const sets: string[] = []
  // 열 이름은 코드에 적힌 것만 쓴다 (입력값의 키를 SQL에 넣지 않는다)
  const columns = [
    ['title', data.title],
    ['body', data.body],
    ['image_url', data.imageUrl],
  ] as const
  for (const [column, value] of columns) {
    if (value === undefined) continue
    params.push(value)
    sets.push(`${column} = $${params.length}`)
  }
  const [row] = await query(
    sql,
    `with p as (
       update posts set ${sets.join(', ')}
       where id = $1 and author_id = $2 and deleted_at is null
       returning *
     )
     select ${POST_COLUMNS}, ${COMMENT_COUNT} from p join users u on u.id = p.author_id`,
    params,
  )
  if (!row) {
    await explainPostFailure(sql, id, authorId)
    notFound()
  }
  return rowToDbPost(row)
}

/** 거래 상태 변경 (open · reserved · done). 판매·구매 글, 작성자 본인만 */
export async function updateTradeStatus(id: string, authorId: string, status: TradeStatus): Promise<DbPost> {
  requireAuthor(authorId)
  requireUuid(id, '게시글을 찾을 수 없습니다.')
  const next = validateTradeStatus(status)
  const sql = requireDb()
  const [row] = await query(
    sql,
    `with p as (
       update posts set trade_status = $3
       where id = $1 and author_id = $2 and deleted_at is null and category in ('sale', 'buy')
       returning *
     )
     select ${POST_COLUMNS}, ${COMMENT_COUNT} from p join users u on u.id = p.author_id`,
    [id, authorId, next],
  )
  if (!row) {
    await explainPostFailure(sql, id, authorId)
    throw new CommunityError('판매·구매 글만 거래 상태를 바꿀 수 있습니다.', 400)
  }
  return rowToDbPost(row)
}

/** 소프트 삭제 (deleted_at 기록). 작성자 본인만 */
export async function deletePost(id: string, authorId: string): Promise<void> {
  requireAuthor(authorId)
  requireUuid(id, '게시글을 찾을 수 없습니다.')
  const sql = requireDb()
  const rows = await query(sql, 'update posts set deleted_at = now() where id = $1 and author_id = $2 and deleted_at is null returning id', [id, authorId])
  if (!rows.length) {
    await explainPostFailure(sql, id, authorId)
    notFound()
  }
}

/** 조회수 +1. 글이 없거나 삭제됐으면 false */
export async function incrementViewCount(id: string): Promise<boolean> {
  if (!isUuid(id)) return false
  const sql = requireDb()
  const rows = await query(sql, 'update posts set view_count = view_count + 1 where id = $1 and deleted_at is null returning id', [id])
  return rows.length > 0
}

// ── 댓글 ──

/** 글의 댓글 (오래된 순). 글이 삭제됐으면 빈 목록 */
export async function listComments(postId: string): Promise<DbComment[]> {
  if (!isUuid(postId)) return []
  const sql = requireDb()
  const rows = await query(
    sql,
    `select c.id, c.post_id, c.author_id, u.nickname as author_nickname, c.body, c.created_at, c.updated_at
     from comments c
     join users u on u.id = c.author_id
     join posts p on p.id = c.post_id and p.deleted_at is null
     where c.post_id = $1 and c.deleted_at is null
     order by c.created_at, c.id`,
    [postId],
  )
  return rows.map(rowToDbComment)
}

/** 새 댓글. 글이 없거나 삭제됐으면 404 */
export async function createComment(input: unknown): Promise<DbComment> {
  const data = validateCreateComment(input)
  const sql = requireDb()
  const [row] = await withForeignKeyCheck(() => query(
    sql,
    `with c as (
       insert into comments (post_id, author_id, body)
       select $1::uuid, $2::uuid, $3
       where exists (select 1 from posts where id = $1 and deleted_at is null)
       returning *
     )
     select c.id, c.post_id, c.author_id, u.nickname as author_nickname, c.body, c.created_at, c.updated_at
     from c join users u on u.id = c.author_id`,
    [data.postId, data.authorId, data.body],
  ), '작성자 정보를 찾을 수 없습니다.')
  if (!row) notFound()
  return rowToDbComment(row)
}

/** 댓글 소프트 삭제. 작성자 본인만 */
export async function deleteComment(id: string, authorId: string): Promise<void> {
  requireAuthor(authorId)
  requireUuid(id, '댓글을 찾을 수 없습니다.')
  const sql = requireDb()
  const rows = await query(sql, 'update comments set deleted_at = now() where id = $1 and author_id = $2 and deleted_at is null returning id', [id, authorId])
  if (rows.length) return
  const [row] = await query(sql, 'select author_id from comments where id = $1 and deleted_at is null', [id])
  if (!row) throw new CommunityError('댓글을 찾을 수 없습니다.', 404)
  throw new CommunityError('작성자만 삭제할 수 있습니다.', 403)
}
