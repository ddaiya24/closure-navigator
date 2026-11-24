import Anthropic from '@anthropic-ai/sdk'
import {
  ANALYZE_MODEL,
  MAX_IMAGE_EDGE,
  MAX_REQUEST_BYTES,
  normalizeDetections,
  type AnalyzeResponse,
} from '@/lib/disposal'
import {
  ANALYZE_OUTPUT_SCHEMA,
  buildAnalyzeSystemPrompt,
  buildAnalyzeUserText,
} from '@/lib/disposal/analyze/prompt'

// POST: 사진 1장 → Claude Opus → 처분 품목 목록(AnalyzedItem[])
export const maxDuration = 60

function fail(status: number, error: string) {
  return Response.json({ ok: false, error } satisfies AnalyzeResponse, { status })
}

const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/

function isEdge(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= MAX_IMAGE_EDGE
}

export async function POST(request: Request) {
  // API 키는 서버에서만 읽는다. NEXT_PUBLIC_ 접두사를 쓰지 않는다.
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return fail(
      500,
      '서버에 AI 키가 설정되지 않아 분석할 수 없어요. 관리자는 .env.local에 ANTHROPIC_API_KEY를 넣고 서버를 다시 시작해 주세요.',
    )
  }

  const tooLarge = () =>
    fail(413, '사진 용량이 너무 커서 보낼 수 없어요. 사진을 지운 뒤 다시 골라 주세요(자동으로 줄여서 보냅니다).')
  const declared = Number(request.headers.get('content-length') ?? 0)
  if (declared > MAX_REQUEST_BYTES) return tooLarge()

  let body: unknown
  try {
    const raw = await request.text()
    if (new TextEncoder().encode(raw).length > MAX_REQUEST_BYTES) return tooLarge()
    body = JSON.parse(raw)
  } catch {
    return fail(400, '요청 형식이 올바르지 않아요. 페이지를 새로고침한 뒤 다시 시도해 주세요.')
  }

  const { image, mediaType, width, height } = (body ?? {}) as Record<string, unknown>
  if (
    typeof image !== 'string' ||
    image.length === 0 ||
    !BASE64_PATTERN.test(image) ||
    mediaType !== 'image/jpeg' ||
    !isEdge(width) ||
    !isEdge(height)
  ) {
    return fail(400, '사진 정보가 올바르지 않아요. 사진을 지운 뒤 다시 골라 주세요.')
  }

  const client = new Anthropic({ apiKey, timeout: 55_000, maxRetries: 1 })

  try {
    const response = await client.beta.messages.create({
      model: ANALYZE_MODEL,
      max_tokens: 16000,
      // 안전 분류기가 거절하면 서버에서 다른 모델로 다시 시도한다
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: {
        effort: 'medium',
        format: { type: 'json_schema', schema: ANALYZE_OUTPUT_SCHEMA },
      },
      system: buildAnalyzeSystemPrompt(),
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mediaType, data: image } },
            { type: 'text', text: buildAnalyzeUserText(width, height) },
          ],
        },
      ],
    })

    if (response.stop_reason === 'refusal') {
      return fail(422, '이 사진은 분석할 수 없었어요. 매장 가구·집기가 잘 보이는 다른 사진으로 다시 시도해 주세요.')
    }
    if (response.stop_reason === 'max_tokens') {
      return fail(
        422,
        '사진에 물건이 너무 많아 분석이 끝나지 않았어요. 매장을 더 작은 구역으로 나눠 찍어 다시 시도해 주세요.',
      )
    }

    const textBlock = response.content.find((block) => block.type === 'text')
    if (!textBlock || textBlock.type !== 'text') {
      return fail(502, 'AI 응답이 비어 있어요. 잠시 후 다시 시도해 주세요.')
    }

    let parsed: unknown
    try {
      parsed = JSON.parse(textBlock.text)
    } catch {
      return fail(502, 'AI 응답을 읽지 못했어요. 잠시 후 다시 시도해 주세요.')
    }

    return Response.json({ ok: true, items: normalizeDetections(parsed, width, height) } satisfies AnalyzeResponse)
  } catch (error) {
    return fail(...describeApiError(error))
  }
}

// SDK 오류를 사용자에게 보여 줄 상태 코드와 한국어 문구로 바꾼다. 구체적인 오류부터 확인한다.
function describeApiError(error: unknown): [number, string] {
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
    console.error('[disposal/analyze] 인증 오류', error.status)
    return [500, 'AI 키가 올바르지 않거나 권한이 없어 분석할 수 없어요. 관리자는 ANTHROPIC_API_KEY를 확인해 주세요.']
  }
  if (error instanceof Anthropic.RateLimitError) {
    return [429, '지금 분석 요청이 많아요. 1분쯤 뒤에 다시 시도해 주세요.']
  }
  if (error instanceof Anthropic.BadRequestError) {
    console.error('[disposal/analyze] 잘못된 요청', error.message)
    return [400, '이 사진은 분석할 수 없는 형식이에요. 사진을 지운 뒤 다른 사진으로 다시 시도해 주세요.']
  }
  if (error instanceof Anthropic.APIConnectionTimeoutError) {
    return [504, '분석 시간이 너무 오래 걸렸어요. 잠시 후 다시 시도하거나, 더 작은 구역으로 나눠 찍어 주세요.']
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return [502, 'AI 서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.']
  }
  if (error instanceof Anthropic.InternalServerError) {
    return [503, 'AI 서버가 잠시 바빠요. 1~2분 뒤에 다시 시도해 주세요.']
  }
  if (error instanceof Anthropic.APIError) {
    console.error('[disposal/analyze] API 오류', error.status, error.message)
    return [502, `분석 중 오류가 났어요(${error.status ?? '알 수 없음'}). 잠시 후 다시 시도해 주세요.`]
  }
  console.error('[disposal/analyze] 알 수 없는 오류', error)
  return [500, '분석 중 알 수 없는 오류가 났어요. 잠시 후 다시 시도해 주세요.']
}
