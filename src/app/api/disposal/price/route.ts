import Anthropic from '@anthropic-ai/sdk'
import {
  MAX_PRICE_SAMPLES,
  MAX_SEARCH_QUERY_LENGTH,
  PRICE_MODEL,
  PRICE_SEARCH_MAX_USES,
  type PriceResponse,
} from '@/lib/disposal'
import { buildPriceSystemPrompt, buildPriceUserText, PRICE_OUTPUT_SCHEMA } from '@/lib/disposal/price/prompt'
import { normalizePriceSamples, urlKey } from '@/lib/disposal/price/samples'

// POST: searchQuery → Claude Sonnet + 웹 검색 → PriceSample[] (계산하지 않는다)
export const maxDuration = 60

const MAX_CONTINUATIONS = 2

function fail(status: number, error: string) {
  return Response.json({ ok: false, error } satisfies PriceResponse, { status })
}

export async function POST(request: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return fail(
      500,
      '서버에 AI 키가 설정되지 않아 가격을 찾을 수 없어요. 관리자는 .env.local에 ANTHROPIC_API_KEY를 넣고 서버를 다시 시작해 주세요.',
    )
  }

  let searchQuery: string
  try {
    const body = (await request.json()) as Record<string, unknown> | null
    searchQuery = typeof body?.searchQuery === 'string' ? body.searchQuery.trim() : ''
  } catch {
    return fail(400, '요청 형식이 올바르지 않아요. 페이지를 새로고침한 뒤 다시 시도해 주세요.')
  }
  if (!searchQuery || searchQuery.length > MAX_SEARCH_QUERY_LENGTH) {
    return fail(400, `검색어는 1~${MAX_SEARCH_QUERY_LENGTH}자로 적어 주세요. 품목 이름을 짧게 고친 뒤 다시 시도해 주세요.`)
  }

  const client = new Anthropic({ apiKey, timeout: 55_000, maxRetries: 1 })
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: 'user', content: buildPriceUserText(searchQuery) }]

  try {
    let response: Anthropic.Beta.BetaMessage | null = null
    const searchedUrls = new Set<string>()
    let searched = false

    // 서버 도구가 반복 한도에 걸리면 pause_turn으로 멈춘다. 그대로 이어서 보낸다(최대 2번).
    for (let turn = 0; turn <= MAX_CONTINUATIONS; turn++) {
      response = await client.beta.messages.create({
        model: PRICE_MODEL,
        max_tokens: 16000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: {
          effort: 'medium',
          format: { type: 'json_schema', schema: PRICE_OUTPUT_SCHEMA },
        },
        system: buildPriceSystemPrompt(MAX_PRICE_SAMPLES),
        // 쇼핑몰 페이지는 가져오지 않는다(web_fetch 미사용). 검색 결과만 쓴다.
        tools: [
          {
            type: 'web_search_20260209',
            name: 'web_search',
            max_uses: PRICE_SEARCH_MAX_USES,
            user_location: { type: 'approximate', country: 'KR' },
          },
        ],
        messages,
      })

      for (const block of response.content) {
        if (block.type === 'web_search_tool_result' && Array.isArray(block.content)) {
          searched = true
          for (const result of block.content) searchedUrls.add(urlKey(result.url))
        }
      }
      if (response.stop_reason !== 'pause_turn') break
      messages.push({ role: 'assistant', content: response.content })
    }

    if (!response) return fail(502, 'AI 응답이 비어 있어요. 잠시 후 다시 시도해 주세요.')
    if (response.stop_reason === 'refusal') {
      return fail(422, '이 검색어로는 가격을 찾을 수 없었어요. 품목 이름을 바꾸거나 가격을 직접 입력해 주세요.')
    }
    if (response.stop_reason === 'pause_turn') {
      return fail(504, '가격 검색이 너무 오래 걸렸어요. 잠시 후 다시 시도하거나 가격을 직접 입력해 주세요.')
    }

    const textBlock = response.content.findLast((block) => block.type === 'text')
    if (!textBlock || textBlock.type !== 'text') {
      return fail(502, 'AI 응답이 비어 있어요. 잠시 후 다시 시도하거나 가격을 직접 입력해 주세요.')
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(textBlock.text)
    } catch {
      return fail(502, 'AI 응답을 읽지 못했어요. 잠시 후 다시 시도하거나 가격을 직접 입력해 주세요.')
    }

    // 검색 결과 블록이 있으면 그 URL만 인정한다. 검색이 없었다면 출처를 확인할 수 없으므로 아무것도 인정하지 않는다.
    const samples = normalizePriceSamples(parsed, searched ? searchedUrls : new Set())
    return Response.json({ ok: true, samples } satisfies PriceResponse)
  } catch (error) {
    return fail(...describeApiError(error))
  }
}

function describeApiError(error: unknown): [number, string] {
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
    console.error('[disposal/price] 인증 오류', error.status)
    return [500, 'AI 키가 올바르지 않거나 권한이 없어 가격을 찾을 수 없어요. 관리자는 ANTHROPIC_API_KEY를 확인해 주세요.']
  }
  if (error instanceof Anthropic.RateLimitError) {
    return [429, '지금 요청이 많아요. 1분쯤 뒤에 다시 검색하거나, 가격을 직접 입력해 주세요.']
  }
  if (error instanceof Anthropic.BadRequestError) {
    console.error('[disposal/price] 잘못된 요청', error.message)
    return [400, '가격 검색 요청이 거절됐어요. 품목 이름을 바꿔 다시 검색하거나, 가격을 직접 입력해 주세요.']
  }
  if (error instanceof Anthropic.APIConnectionTimeoutError) {
    return [504, '가격 검색이 너무 오래 걸렸어요. 잠시 후 다시 검색하거나, 가격을 직접 입력해 주세요.']
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return [502, 'AI 서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 검색해 주세요.']
  }
  if (error instanceof Anthropic.InternalServerError) {
    return [503, 'AI 서버가 잠시 바빠요. 1~2분 뒤에 다시 검색하거나, 가격을 직접 입력해 주세요.']
  }
  if (error instanceof Anthropic.APIError) {
    console.error('[disposal/price] API 오류', error.status, error.message)
    return [502, `가격 검색 중 오류가 났어요(${error.status ?? '알 수 없음'}). 잠시 후 다시 검색하거나, 가격을 직접 입력해 주세요.`]
  }
  console.error('[disposal/price] 알 수 없는 오류', error)
  return [500, '가격 검색 중 알 수 없는 오류가 났어요. 잠시 후 다시 검색하거나, 가격을 직접 입력해 주세요.']
}
