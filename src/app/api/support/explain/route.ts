import { EXPLAIN_LIMITS, parseExplainRequest, type ExplainResponse } from '@/lib/support/logic/explainAi'
import { explainWithClaude } from '@/lib/support/server/claudeExplain'

/**
 * POST /api/support/explain — 지원제도 판정 이유를 AI 문장 1~2개로 풀어 준다.
 * - 받는 것: { programName, verdict, conditions: [{ label, status, userValue }] } (판정 결과만, 다른 키는 거절)
 * - Claude API 키는 서버 환경변수 ANTHROPIC_API_KEY에서만 읽는다 (NEXT_PUBLIC_ 금지)
 * - 키가 없거나 실패·모순이면 200으로 { ok: false, reason }을 돌려준다 → 화면은 템플릿 문장을 쓴다
 * - 요청 형식이 틀리면 400, 너무 크면 413
 */
export async function POST(request: Request): Promise<Response> {
  const declared = Number(request.headers.get('content-length') ?? '0')
  if (declared > EXPLAIN_LIMITS.bodyChars * 4) return fail(413)

  let text: string
  try {
    text = await request.text()
  } catch {
    return fail(400)
  }
  if (text.length > EXPLAIN_LIMITS.bodyChars) return fail(413)

  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return fail(400)
  }
  const req = parseExplainRequest(body)
  if (!req) return fail(400)

  const result = await explainWithClaude(req, {
    apiKey: process.env.ANTHROPIC_API_KEY,
    model: process.env.ANTHROPIC_MODEL,
  })
  return Response.json(result)
}

function fail(status: 400 | 413): Response {
  const result: ExplainResponse = { ok: false, reason: 'invalid-request' }
  return Response.json(result, { status })
}
