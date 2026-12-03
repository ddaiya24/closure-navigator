import 'server-only'
import { DbNotConfiguredError, isDbConfigured } from '@/lib/shared/db/client'
import { CommunityError } from '../types'
import { CommunityValidationError } from '../db/validation'
import { getCurrentUser, type CurrentUser } from './currentUser'
import { PostRateLimitError } from './repository'

/**
 * 커뮤니티 API 라우트 공통 처리 (서버 전용, 2026-12-03).
 * 응답 형식: 성공은 JSON, 실패는 { error: 사용자에게 보일 문장, issues?: [{ field, message }] }
 * - 400 검증 실패(issues에 항목별 이유) · 401 체험 사용자 미선택 · 403 남의 글·댓글 · 404 없는 글
 * - 413 본문이 너무 큼 · 429 글을 너무 자주 올림(Retry-After 헤더) · 503 DB 미설정(mode: 'local' → 화면은 로컬 체험 모드)
 * - 그 밖의 오류(쿼리·연결 오류 등)는 서버 로그에만 남기고 화면에는 일반 문장만 보낸다
 */

const MAX_BODY_BYTES = 64 * 1024

export function errorResponse(status: number, error: string, extra: Record<string, unknown> = {}, headers: HeadersInit = {}) {
  return Response.json({ error, ...extra }, { status, headers })
}

/** JSON 본문 읽기. 너무 크면 413, JSON이 아니면 400 */
export async function readJson(request: Request): Promise<unknown> {
  const declared = Number(request.headers.get('content-length') ?? '0')
  if (declared > MAX_BODY_BYTES) throw new CommunityError('요청 내용이 너무 큽니다.', 413)
  const text = await request.text()
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) throw new CommunityError('요청 내용이 너무 큽니다.', 413)
  try {
    return JSON.parse(text)
  } catch {
    throw new CommunityError('요청 형식이 올바르지 않습니다. 새로고침한 뒤 다시 시도해주세요.', 400)
  }
}

/** 로그인(체험 사용자 선택)이 필요한 동작 */
export async function requireUser(request: Request): Promise<CurrentUser> {
  const user = await getCurrentUser(request)
  if (!user) throw new CommunityError('로그인이 필요합니다. 화면 위에서 체험 사용자를 선택해주세요.', 401)
  return user
}

function dbNotConfigured() {
  return errorResponse(503, 'DB가 설정되지 않아 커뮤니티를 로컬 체험 모드로 사용합니다.', { mode: 'local' })
}

/** 라우트 본문을 감싸 오류를 상태 코드로 바꾼다 */
export async function handle(request: Request, run: () => Promise<Response>): Promise<Response> {
  if (!isDbConfigured()) return dbNotConfigured()
  try {
    return await run()
  } catch (error) {
    if (error instanceof CommunityValidationError) return errorResponse(400, error.message, { issues: error.issues })
    if (error instanceof PostRateLimitError) {
      return errorResponse(429, error.message, { retryAfterSeconds: error.retryAfterSeconds }, { 'Retry-After': String(error.retryAfterSeconds) })
    }
    if (error instanceof CommunityError) return errorResponse(error.status, error.message)
    if (error instanceof DbNotConfiguredError) return dbNotConfigured()
    // 쿼리·연결 주소 등이 담길 수 있으므로 서버 로그에만
    console.error(`[community api] ${request.method} ${new URL(request.url).pathname}`, error)
    return errorResponse(500, '잠시 문제가 생겼습니다. 잠시 뒤 다시 시도해주세요.')
  }
}
