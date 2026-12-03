import { CommunityError } from '../types'
import {
  DB_CATEGORIES,
  LIMITS,
  POST_SOURCES,
  TRADE_STATUSES,
  type CreateCommentInput,
  type CreatePostInput,
  type DbCategory,
  type ListPostsOptions,
  type PostSource,
  type TradeStatus,
  type UpdatePostInput,
} from './schema'

/**
 * DB에 넣기 전 입력 검증 (순수 함수, 2026-12-03). 프로젝트에 검증 라이브러리가 없어 직접 작성했다.
 * 실패하면 어느 항목(field)이 왜(message) 틀렸는지 모두 담은 CommunityValidationError를 던진다.
 * 제목·본문·댓글은 앞뒤 공백을 지운 뒤 글자 수(char_length와 같은 코드 포인트 수)로 센다.
 */

export interface ValidationIssue {
  field: string
  message: string
}

export class CommunityValidationError extends CommunityError {
  issues: ValidationIssue[]
  constructor(issues: ValidationIssue[]) {
    super(issues.map((issue) => issue.message).join(' '), 400)
    this.name = 'CommunityValidationError'
    this.issues = issues
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value)
}

export function charLength(value: string): number {
  return Array.from(value).length
}

export function isDbCategory(value: unknown): value is DbCategory {
  return typeof value === 'string' && (DB_CATEGORIES as readonly string[]).includes(value)
}

export function isTradeStatus(value: unknown): value is TradeStatus {
  return typeof value === 'string' && (TRADE_STATUSES as readonly string[]).includes(value)
}

function isPostSource(value: unknown): value is PostSource {
  return typeof value === 'string' && (POST_SOURCES as readonly string[]).includes(value)
}

/** 검증을 모아서 한 번에 던진다 */
class Collector {
  issues: ValidationIssue[] = []
  add(field: string, message: string) {
    this.issues.push({ field, message })
  }
  done() {
    if (this.issues.length) throw new CommunityValidationError(this.issues)
  }
}

function text(c: Collector, field: string, label: string, value: unknown, max: number): string {
  if (typeof value !== 'string' || !value.trim()) {
    c.add(field, `${label}을 입력해주세요.`)
    return ''
  }
  const trimmed = value.trim()
  if (charLength(trimmed) > max) c.add(field, `${label}은 ${max.toLocaleString('ko-KR')}자 이하로 입력해주세요. (지금 ${charLength(trimmed).toLocaleString('ko-KR')}자)`)
  return trimmed
}

function uuid(c: Collector, field: string, label: string, value: unknown) {
  if (!isUuid(value)) c.add(field, `${label} 형식이 올바르지 않습니다.`)
  return value as string
}

/** HTTPS 주소만, 계정 정보가 들어간 주소는 거절. 빈 값·null은 사진 없음 */
function imageUrl(c: Collector, value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'string' || value.length > LIMITS.imageUrlMax) {
    c.add('imageUrl', `사진 주소는 ${LIMITS.imageUrlMax}자 이하의 HTTPS 주소로 입력해주세요.`)
    return null
  }
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password) throw new Error()
  } catch {
    c.add('imageUrl', '사진 주소는 https://로 시작하는 주소로 입력해주세요.')
  }
  return value
}

export function validateCreatePost(input: unknown): Required<CreatePostInput> {
  const c = new Collector()
  const v = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const authorId = uuid(c, 'authorId', '작성자', v.authorId)
  if (!isDbCategory(v.category)) c.add('category', `게시판은 ${DB_CATEGORIES.join(', ')} 중 하나여야 합니다.`)
  const title = text(c, 'title', '제목', v.title, LIMITS.titleMax)
  const body = text(c, 'body', '본문', v.body, LIMITS.bodyMax)
  const image = imageUrl(c, v.imageUrl)
  let source: PostSource = 'manual'
  if (v.source !== undefined) {
    if (isPostSource(v.source)) source = v.source
    else c.add('source', `출처는 ${POST_SOURCES.join(', ')} 중 하나여야 합니다.`)
  }
  let disposalDraftId: string | null = null
  if (v.disposalDraftId !== undefined && v.disposalDraftId !== null && v.disposalDraftId !== '') {
    if (typeof v.disposalDraftId !== 'string' || charLength(v.disposalDraftId) > LIMITS.disposalDraftIdMax) {
      c.add('disposalDraftId', `물품 정리 초안 ID는 ${LIMITS.disposalDraftIdMax}자 이하 문자열이어야 합니다.`)
    } else if (source !== 'disposal') {
      c.add('disposalDraftId', "물품 정리 초안 ID는 출처가 'disposal'인 글에만 넣을 수 있습니다.")
    } else disposalDraftId = v.disposalDraftId
  }
  c.done()
  return { authorId, category: v.category as DbCategory, title, body, imageUrl: image, source, disposalDraftId }
}

/** 바꿀 값만 검증해 돌려준다. 바꿀 값이 하나도 없으면 오류 */
export function validateUpdatePost(input: unknown): UpdatePostInput {
  const c = new Collector()
  const v = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const out: UpdatePostInput = {}
  if ('category' in v) c.add('category', '게시판은 수정할 수 없습니다.')
  if (v.title !== undefined) out.title = text(c, 'title', '제목', v.title, LIMITS.titleMax)
  if (v.body !== undefined) out.body = text(c, 'body', '본문', v.body, LIMITS.bodyMax)
  if (v.imageUrl !== undefined) out.imageUrl = imageUrl(c, v.imageUrl)
  if (!c.issues.length && !Object.keys(out).length) c.add('input', '수정할 내용이 없습니다.')
  c.done()
  return out
}

export function validateTradeStatus(value: unknown): TradeStatus {
  if (!isTradeStatus(value)) throw new CommunityValidationError([{ field: 'status', message: `거래 상태는 ${TRADE_STATUSES.join(', ')} 중 하나여야 합니다.` }])
  return value
}

export function validateCreateComment(input: unknown): CreateCommentInput {
  const c = new Collector()
  const v = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const postId = uuid(c, 'postId', '게시글', v.postId)
  const authorId = uuid(c, 'authorId', '작성자', v.authorId)
  const body = text(c, 'body', '댓글', v.body, LIMITS.commentMax)
  c.done()
  return { postId, authorId, body }
}

/** 목록 조건 정리: 게시판 확인, 검색어 앞뒤 공백 제거(빈 값이면 없음), 개수는 1~50 (기본 20) */
export function normalizeListOptions(options: ListPostsOptions = {}): { category: DbCategory | null; search: string | null; limit: number; cursor: string | null } {
  const c = new Collector()
  if (options.category !== undefined && !isDbCategory(options.category)) c.add('category', `게시판은 ${DB_CATEGORIES.join(', ')} 중 하나여야 합니다.`)
  const search = typeof options.search === 'string' && options.search.trim() ? options.search.trim() : null
  if (search && charLength(search) > LIMITS.searchMax) c.add('search', `검색어는 ${LIMITS.searchMax}자 이하로 입력해주세요.`)
  const raw = options.limit ?? LIMITS.pageSize
  if (!Number.isInteger(raw) || raw < 1) c.add('limit', '한 번에 가져올 개수는 1 이상의 정수여야 합니다.')
  c.done()
  return { category: options.category ?? null, search, limit: Math.min(raw, LIMITS.pageSizeMax), cursor: options.cursor || null }
}

/** ILIKE 검색어: 사용자가 입력한 \ % _ 를 글자 그대로 찾도록 이스케이프하고 앞뒤에 %를 붙인다 (ESCAPE '\\'와 함께 쓴다) */
export function toIlikePattern(search: string): string {
  return `%${search.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`
}
