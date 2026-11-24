/**
 * 판정 이유 설명 — 화면은 explain() 하나만 부른다.
 *
 * 1. 서버 라우트(/api/support/explain)에 판정 결과만 보내 AI 문장을 받는다 (Claude API는 서버에서만 호출)
 * 2. 키가 없거나, 실패하거나, 판정과 모순되는 문장이면 템플릿 문장(explainVerdict)을 쓴다
 * 같은 입력은 브라우저에서도 다시 요청하지 않는다 (탭을 닫을 때까지 메모리에 보관).
 * 서버가 '키 없음'이라고 답하면 그 뒤로는 요청하지 않고 템플릿만 쓴다.
 */
import type { ProgramMatch, SupportProgram } from '../data/types'
import {
  explainCacheKey,
  isConsistentExplanation,
  toExplainRequest,
  type ExplainResponse,
} from './explainAi'
import { explainVerdict } from './explainTemplate'

export const EXPLAIN_API_PATH = '/api/support/explain'

export interface Explanation {
  text: string
  /** ai: AI 문장 / template: 템플릿 문장 (AI를 쓸 수 없거나 실패·모순) */
  source: 'ai' | 'template'
}

export interface ExplainOptions {
  /** 테스트에서 가짜를 넘긴다 */
  fetchImpl?: (url: string, init: RequestInit) => Promise<Response>
  signal?: AbortSignal
}

const results = new Map<string, Promise<Explanation>>()
let aiUnavailable = false

/** 테스트용: 브라우저 캐시와 '키 없음' 상태를 지운다 */
export function resetExplainer() {
  results.clear()
  aiUnavailable = false
}

/** 템플릿 문장 (AI 없이 바로 쓸 수 있음 — 화면의 첫 표시용) */
export function templateExplanation(match: ProgramMatch, program: SupportProgram): Explanation {
  return { text: explainVerdict(match, program), source: 'template' }
}

/** 판정 이유 한두 문장. 절대 실패하지 않는다 (실패하면 템플릿) */
export function explain(match: ProgramMatch, program: SupportProgram, options: ExplainOptions = {}): Promise<Explanation> {
  const template = templateExplanation(match, program)
  if (aiUnavailable) return Promise.resolve(template)
  const request = toExplainRequest(match, program)
  const key = explainCacheKey(request)
  const cached = results.get(key)
  if (cached) return cached

  const fetchImpl = options.fetchImpl ?? fetch
  // Promise.resolve().then으로 감싸 catch가 results.set보다 먼저 실행되지 않게 한다
  const promise = Promise.resolve().then(async (): Promise<Explanation> => {
    try {
      const res = await fetchImpl(EXPLAIN_API_PATH, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(request),
        signal: options.signal,
      })
      const data = (await res.json()) as ExplainResponse
      if (data.ok && isConsistentExplanation(data.text, request)) return { text: data.text, source: 'ai' }
      if (!data.ok && data.reason === 'missing-key') aiUnavailable = true
    } catch {
      // 네트워크 오류·중단 — 다음에 다시 시도할 수 있게 캐시에서 뺀다
      results.delete(key)
    }
    return template
  })
  results.set(key, promise)
  return promise
}
