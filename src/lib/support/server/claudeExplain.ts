/**
 * AI 추천 이유 설명 — Claude API 호출 (서버 전용).
 * /api/support/explain 라우트에서만 쓴다. API 키는 서버 환경변수 ANTHROPIC_API_KEY에서만 읽고 응답·로그에 넣지 않는다.
 *
 * 요청 형식 (2026-11-03 기준 Claude API 참고 자료로 확인, 구조화 스크립트와 같은 형식)
 * - POST https://api.anthropic.com/v1/messages, 헤더 x-api-key / anthropic-version: 2026-10-21 (새 패키지 없이 fetch —
 *   SDK를 넣으려면 팀 공용 package.json을 바꿔야 해서 쓰지 않는다)
 * - 기본 모델 claude-opus-5-5 (ANTHROPIC_MODEL로 바꿀 수 있음). 짧은 설명이라 effort 'low'.
 *   이 모델은 생각(thinking)을 끌 수 없고 생각도 max_tokens에 포함되므로 max_tokens를 넉넉히(1024) 두고, 문장 길이는 지시문과 검사로 제한한다
 * - 안전 분류기가 거절하면 서버 측 대체 모델로 다시 시도 (fallbacks: 'default' + anthropic-beta: server-side-fallback-2026-07-01)
 * - 지시문이 짧아(캐시 최소 길이 미만) 프롬프트 캐시는 쓰지 않는다. 대신 같은 입력의 결과를 서버 메모리에 캐시한다
 */
import {
  cleanExplanation,
  explainCacheKey,
  EXPLAIN_SYSTEM_PROMPT,
  explainUserMessage,
  isConsistentExplanation,
  type ExplainRequest,
  type ExplainResponse,
} from '../logic/explainAi'

export const CLAUDE_API_URL = 'https://api.anthropic.com/v1/messages'
export const CLAUDE_API_VERSION = '2026-10-21'
export const DEFAULT_EXPLAIN_MODEL = 'claude-opus-5-5'
const FALLBACK_MODELS = new Set(['claude-opus-5-5', 'claude-opus-5', 'claude-fable-5-2', 'claude-fable-5-1', 'claude-sonnet-5-5'])
const FALLBACK_BETA = 'server-side-fallback-2026-07-01'
const TIMEOUT_MS = 20_000
/** 캐시할 결과 수 (넘으면 오래된 것부터 지운다) */
export const EXPLAIN_CACHE_SIZE = 500

export interface ExplainEnv {
  apiKey: string | undefined
  model: string | undefined
}

type FetchLike = (url: string, init: RequestInit) => Promise<Response>

/** 같은 입력 → 결과 (성공과 '모순'만 저장, 네트워크·서버 오류는 다시 시도할 수 있게 저장하지 않음) */
const cache = new Map<string, ExplainResponse>()
/** 같은 입력이 동시에 들어오면 한 번만 호출 */
const inFlight = new Map<string, Promise<ExplainResponse>>()

export function clearExplainCache() {
  cache.clear()
  inFlight.clear()
}

function remember(key: string, value: ExplainResponse) {
  if (cache.size >= EXPLAIN_CACHE_SIZE) cache.delete(cache.keys().next().value as string)
  cache.set(key, value)
}

export function buildExplainBody(req: ExplainRequest, model: string) {
  const body: Record<string, unknown> = {
    model,
    max_tokens: 1024,
    output_config: { effort: 'low' },
    system: EXPLAIN_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: explainUserMessage(req) }],
  }
  if (FALLBACK_MODELS.has(model)) body.fallbacks = 'default'
  return body
}

async function callClaude(req: ExplainRequest, env: { apiKey: string; model: string }, fetchImpl: FetchLike): Promise<ExplainResponse> {
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    'x-api-key': env.apiKey,
    'anthropic-version': CLAUDE_API_VERSION,
  }
  if (FALLBACK_MODELS.has(env.model)) headers['anthropic-beta'] = FALLBACK_BETA

  let res: Response
  try {
    res = await fetchImpl(CLAUDE_API_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify(buildExplainBody(req, env.model)),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch {
    return { ok: false, reason: 'api-error' }
  }
  if (!res.ok) {
    console.warn(`[support/explain] Claude API ${res.status}`)
    return { ok: false, reason: 'api-error' }
  }
  let json: { stop_reason?: string; content?: { type: string; text?: string }[] }
  try {
    json = await res.json()
  } catch {
    return { ok: false, reason: 'api-error' }
  }
  if (json.stop_reason !== 'end_turn') return { ok: false, reason: 'api-error' } // refusal·max_tokens 등
  const text = cleanExplanation(
    (json.content ?? [])
      .filter((b) => b.type === 'text' && typeof b.text === 'string')
      .map((b) => b.text)
      .join(' '),
  )
  if (!text) return { ok: false, reason: 'empty' }
  return isConsistentExplanation(text, req) ? { ok: true, text } : { ok: false, reason: 'inconsistent' }
}

/**
 * 판정 결과 → AI 설명. 키가 없으면 바로 missing-key (호출하지 않음).
 * 같은 입력(모델 포함)은 캐시에서 돌려준다.
 */
export async function explainWithClaude(
  req: ExplainRequest,
  env: ExplainEnv,
  fetchImpl: FetchLike = fetch,
): Promise<ExplainResponse> {
  const apiKey = env.apiKey?.trim()
  if (!apiKey) return { ok: false, reason: 'missing-key' }
  const model = env.model?.trim() || DEFAULT_EXPLAIN_MODEL
  const key = `${model}\n${explainCacheKey(req)}`

  const cached = cache.get(key)
  if (cached) return cached
  const running = inFlight.get(key)
  if (running) return running

  const promise = callClaude(req, { apiKey, model }, fetchImpl).then((result) => {
    if (result.ok || result.reason === 'inconsistent' || result.reason === 'empty') remember(key, result)
    return result
  })
  inFlight.set(key, promise)
  try {
    return await promise
  } finally {
    inFlight.delete(key)
  }
}
