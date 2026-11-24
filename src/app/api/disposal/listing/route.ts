import Anthropic from '@anthropic-ai/sdk'
import {
  findUnknownNumbers,
  LISTING_BODY_MAX,
  LISTING_MODEL,
  LISTING_TITLE_MAX,
  type ListingItemInput,
  type ListingResponse,
} from '@/lib/disposal'
import { buildListingSystemPrompt, buildListingUserText, LISTING_OUTPUT_SCHEMA } from '@/lib/disposal/listing/prompt'

// POST: 확정 품목 1개 → Claude Opus → 판매글 제목·본문
export const maxDuration = 60

function fail(status: number, error: string) {
  return Response.json({ ok: false, error } satisfies ListingResponse, { status })
}

const str = (v: unknown, max: number) => (typeof v === 'string' && v.trim().length > 0 && v.length <= max ? v.trim() : null)
const int = (v: unknown, min: number, max: number) =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : null

function parseItem(body: unknown): ListingItemInput | null {
  const item = (body as { item?: Record<string, unknown> } | null)?.item
  if (!item || typeof item !== 'object') return null
  const name = str(item.name, 100)
  const category = str(item.category, 50) ?? '기타'
  const quantity = int(item.quantity, 1, 9999)
  const conditionScore = int(item.conditionScore, 1, 10)
  const unitPrice = int(item.unitPrice, 1, 1_000_000_000)
  const material = item.material === null ? null : str(item.material, 50)
  const conditionReason = typeof item.conditionReason === 'string' ? item.conditionReason.trim().slice(0, 500) : ''
  if (!name || quantity === null || conditionScore === null || unitPrice === null) return null
  return { name, category, quantity, material, conditionScore, conditionReason, unitPrice }
}

function clip(text: string, max: number): string {
  return Array.from(text.trim()).slice(0, max).join('')
}

export async function POST(request: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return fail(
      500,
      '서버에 AI 키가 설정되지 않아 판매글을 만들 수 없어요. 관리자는 .env.local에 ANTHROPIC_API_KEY를 넣고 서버를 다시 시작해 주세요.',
    )
  }

  let item: ListingItemInput | null
  try {
    item = parseItem(await request.json())
  } catch {
    return fail(400, '요청 형식이 올바르지 않아요. 페이지를 새로고침한 뒤 다시 시도해 주세요.')
  }
  if (!item) {
    return fail(400, '품목 정보가 올바르지 않아요. 목록과 가격을 확정한 뒤 다시 시도해 주세요.')
  }

  const client = new Anthropic({ apiKey, timeout: 25_000, maxRetries: 0 }) // 시도 2번 × 25초가 60초 안에 끝나도록

  try {
    // 받은 값에 없는 숫자가 나오면 한 번 더 쓰게 한다
    let retryNote: string | undefined
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await client.beta.messages.create({
        model: LISTING_MODEL,
        max_tokens: 4000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: {
          effort: 'low',
          format: { type: 'json_schema', schema: LISTING_OUTPUT_SCHEMA },
        },
        system: buildListingSystemPrompt(LISTING_TITLE_MAX),
        messages: [{ role: 'user', content: buildListingUserText(item, retryNote) }],
      })

      if (response.stop_reason === 'refusal') {
        return fail(422, '이 품목은 판매글을 만들 수 없었어요. 품목 이름을 고치거나 직접 써 주세요.')
      }
      const textBlock = response.content.find((block) => block.type === 'text')
      if (!textBlock || textBlock.type !== 'text' || response.stop_reason === 'max_tokens') {
        return fail(502, '판매글을 끝까지 만들지 못했어요. 잠시 후 다시 시도해 주세요.')
      }

      let parsed: { title?: unknown; body?: unknown }
      try {
        parsed = JSON.parse(textBlock.text)
      } catch {
        return fail(502, 'AI 응답을 읽지 못했어요. 잠시 후 다시 시도해 주세요.')
      }
      const title = typeof parsed.title === 'string' ? clip(parsed.title.replace(/\s*\n\s*/g, ' '), LISTING_TITLE_MAX) : ''
      const body = typeof parsed.body === 'string' ? clip(parsed.body, LISTING_BODY_MAX) : ''
      if (!title || !body) return fail(502, 'AI 응답이 비어 있어요. 잠시 후 다시 시도해 주세요.')

      const unknown = findUnknownNumbers(`${title}\n${body}`, item)
      if (unknown.length === 0) return Response.json({ ok: true, title, body } satisfies ListingResponse)

      console.warn('[disposal/listing] 받지 않은 숫자', unknown)
      retryNote = `주의: 이전 초안에 받지 않은 숫자(${unknown.join(', ')})가 있었습니다. 위에 적힌 숫자만, 적힌 표기 그대로 쓰세요.`
    }
    return fail(
      422,
      '판매글에 확인되지 않은 숫자가 들어가 보여 드리지 않았어요. 다시 만들기를 누르거나 직접 써 주세요.',
    )
  } catch (error) {
    return fail(...describeApiError(error))
  }
}

function describeApiError(error: unknown): [number, string] {
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
    console.error('[disposal/listing] 인증 오류', error.status)
    return [500, 'AI 키가 올바르지 않거나 권한이 없어 판매글을 만들 수 없어요. 관리자는 ANTHROPIC_API_KEY를 확인해 주세요.']
  }
  if (error instanceof Anthropic.RateLimitError) {
    return [429, '지금 요청이 많아요. 1분쯤 뒤에 다시 만들어 주세요.']
  }
  if (error instanceof Anthropic.BadRequestError) {
    console.error('[disposal/listing] 잘못된 요청', error.message)
    return [400, '판매글 요청이 거절됐어요. 품목 이름을 고쳐 다시 만들거나 직접 써 주세요.']
  }
  if (error instanceof Anthropic.APIConnectionTimeoutError) {
    return [504, '판매글을 만드는 데 너무 오래 걸렸어요. 잠시 후 다시 만들어 주세요.']
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return [502, 'AI 서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 만들어 주세요.']
  }
  if (error instanceof Anthropic.InternalServerError) {
    return [503, 'AI 서버가 잠시 바빠요. 1~2분 뒤에 다시 만들어 주세요.']
  }
  if (error instanceof Anthropic.APIError) {
    console.error('[disposal/listing] API 오류', error.status, error.message)
    return [502, `판매글을 만드는 중 오류가 났어요(${error.status ?? '알 수 없음'}). 잠시 후 다시 만들어 주세요.`]
  }
  console.error('[disposal/listing] 알 수 없는 오류', error)
  return [500, '판매글을 만드는 중 알 수 없는 오류가 났어요. 잠시 후 다시 만들어 주세요.']
}
