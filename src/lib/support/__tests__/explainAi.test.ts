import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from '@/app/api/support/explain/route'
import { createMockDiagnosis } from '@/lib/shared/diagnosis/mockDiagnosis'
import { SUPPORT_PROGRAMS } from '../data/programs'
import type { ProgramMatch, SupportProgram } from '../data/types'
import {
  cleanExplanation,
  EXPLAIN_LIMITS,
  explainUserMessage,
  isConsistentExplanation,
  parseExplainRequest,
  toExplainRequest,
  type ExplainRequest,
} from '../logic/explainAi'
import { explain, resetExplainer } from '../logic/explainer'
import { explainVerdict } from '../logic/explainTemplate'
import { matchProgram } from '../logic/match'
import { buildExplainBody, clearExplainCache, explainWithClaude } from '../server/claudeExplain'

const TODAY = '2026-11-23'
const demolition = SUPPORT_PROGRAMS.find((p) => p.id === 'hope-return-demolition')!

function program(patch: Partial<SupportProgram> = {}): SupportProgram {
  return {
    id: 'test',
    name: '시험 철거비 지원',
    provider: '시험 기관',
    category: 'closure',
    rules: [
      { id: 'years', field: 'operatingYears', op: 'gte', value: 3, label: '3년 이상 운영' },
      { id: 'leased', field: 'isLeased', op: 'eq', value: true, label: '임차 사업장' },
    ],
    unmappedConditions: [],
    benefit: { summary: '-', maxAmount: null, perPyeong: null },
    timing: { stageId: 'demolition', title: '-' },
    apply: { where: '-', url: 'https://example.com', steps: [], documents: [] },
    basis: { asOf: TODAY, sourceUrl: 'https://example.com', sourceTitle: '-' },
    origin: 'manual',
    ...patch,
  }
}

const diagnosis = (patch = {}) => ({ ...createMockDiagnosis(TODAY), ...patch })
const eligibleMatch = () => matchProgram(program(), diagnosis(), {}, TODAY)
const req = (patch: Partial<ExplainRequest> = {}): ExplainRequest => ({
  programName: '점포 철거비',
  verdict: 'eligible',
  conditions: [{ label: '사업 운영 기간 3년 이상', status: 'pass', userValue: '4년' }],
  ...patch,
})

/** Claude API 응답 흉내 */
function claudeResponse(text: string, stopReason = 'end_turn') {
  return new Response(JSON.stringify({ stop_reason: stopReason, content: [{ type: 'thinking', thinking: '' }, { type: 'text', text }] }), {
    status: 200,
  })
}

describe('toExplainRequest — 판정 결과만 보낸다', () => {
  it('조건 라벨·상태·표시 값만 담고 진단 정보 원본(사업자등록번호·상호 등)은 없다', () => {
    const r = toExplainRequest(eligibleMatch(), program())
    expect(r).toEqual({
      programName: '시험 철거비 지원',
      verdict: 'eligible',
      conditions: [
        { label: '사업 운영 기간 3년 이상', status: 'pass', userValue: '4년' },
        { label: '사업장 임차', status: 'pass', userValue: '임차' },
      ],
    })
    const json = JSON.stringify(toExplainRequest(matchProgram(demolition, diagnosis(), {}, TODAY), demolition))
    expect(json).not.toContain('123-45-67890')
    expect(json).not.toContain('예시식당')
  })

  it('직접 확인할 조건은 manual 상태로 넣고, 만든 요청은 서버 검증을 통과한다', () => {
    const r = toExplainRequest(matchProgram(demolition, diagnosis(), {}, TODAY), demolition)
    expect(r.conditions.some((c) => c.status === 'manual')).toBe(true)
    expect(parseExplainRequest(JSON.parse(JSON.stringify(r)))).toEqual(r)
  })
})

describe('parseExplainRequest — 요청 형식 검증', () => {
  it('정해진 키 외의 값(개인정보 등)이 있으면 거절', () => {
    expect(parseExplainRequest({ ...req(), businessNumber: '123-45-67890' })).toBeNull()
    expect(
      parseExplainRequest(req({ conditions: [{ label: 'x', status: 'pass', userValue: null, extra: 1 } as never] })),
    ).toBeNull()
  })

  it.each([
    ['verdict', req({ verdict: 'maybe' as never })],
    ['status', req({ conditions: [{ label: 'x', status: 'yes' as never, userValue: null }] })],
    ['빈 이름', req({ programName: ' ' })],
    ['긴 라벨', req({ conditions: [{ label: 'x'.repeat(EXPLAIN_LIMITS.label + 1), status: 'pass', userValue: null }] })],
    [
      '조건 수',
      req({ conditions: Array.from({ length: EXPLAIN_LIMITS.conditions + 1 }, () => ({ label: 'x', status: 'pass' as const, userValue: null })) }),
    ],
  ])('형식이 틀리면 거절: %s', (_, body) => {
    expect(parseExplainRequest(body)).toBeNull()
  })

  it('맞는 요청은 그대로', () => {
    expect(parseExplainRequest(req())).toEqual(req())
  })
})

describe('isConsistentExplanation — 판정과 모순되는 문장 거르기', () => {
  it('해당 없음인데 대상이라고 하면 모순', () => {
    const r = req({ verdict: 'ineligible' })
    expect(isConsistentExplanation('운영 기간이 짧아 점포 철거비 지원 대상입니다.', r)).toBe(false)
    expect(isConsistentExplanation('운영 기간이 3년이 되지 않아 점포 철거비 지원 대상이 아닙니다.', r)).toBe(true)
  })

  it('받을 수 있음인데 대상이 아니라고 하면 모순', () => {
    expect(isConsistentExplanation('3년 이상 운영한 임대 매장이므로 점포 철거비 지원 대상입니다.', req())).toBe(true)
    expect(isConsistentExplanation('임대 매장이 아니라 받을 수 없습니다.', req())).toBe(false)
  })

  it('확인 필요는 단정하지 않고 무엇을 확인할지 말해야 한다', () => {
    const r = req({ verdict: 'check', conditions: [{ label: '고용보험 가입', status: 'unknown', userValue: null }] })
    expect(isConsistentExplanation('자영업자 고용보험 가입 여부가 확인되지 않아 실업급여는 확인이 필요합니다.', r)).toBe(true)
    expect(isConsistentExplanation('실업급여 대상입니다.', r)).toBe(false)
    expect(isConsistentExplanation('실업급여를 받을 수 없습니다. 확인하세요.', r)).toBe(false)
    expect(isConsistentExplanation('실업급여 제도예요.', r)).toBe(false) // 확인할 것을 말하지 않음
  })

  it("확인 필요 + '폐업하면 만족' 조건이면 '폐업하면 받을 수 있어요'는 괜찮다", () => {
    const after = req({ verdict: 'check', conditions: [{ label: '폐업 완료', status: 'afterClosure', userValue: '폐업 예정' }] })
    expect(isConsistentExplanation('폐업하면 전직장려수당을 받을 수 있어요. 폐업 신고 뒤 신청하세요.', after)).toBe(true)
    const noAfter = req({ verdict: 'check', conditions: [{ label: '가입', status: 'unknown', userValue: null }] })
    expect(isConsistentExplanation('폐업하면 받을 수 있어요. 가입 여부를 확인하세요.', noAfter)).toBe(false)
  })

  it('너무 길거나 문장이 많으면 모순으로 본다', () => {
    expect(isConsistentExplanation('가'.repeat(EXPLAIN_LIMITS.answer + 1), req())).toBe(false)
    expect(isConsistentExplanation('하나. 둘. 셋. 넷.', req())).toBe(false)
    expect(isConsistentExplanation('  ', req())).toBe(false)
  })

  it('cleanExplanation: 따옴표·마크다운·줄바꿈 정리', () => {
    expect(cleanExplanation('"**대상**입니다.\n- 확인하세요."')).toBe('대상입니다. 확인하세요.')
  })
})

describe('explainWithClaude — 서버의 Claude 호출', () => {
  beforeEach(() => clearExplainCache())

  it('키가 없으면 호출하지 않는다', async () => {
    const fetchImpl = vi.fn()
    expect(await explainWithClaude(req(), { apiKey: '', model: undefined }, fetchImpl)).toEqual({ ok: false, reason: 'missing-key' })
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('요청 형식: 기본 모델, 짧은 응답(effort low), 거절 시 대체 모델, 키는 헤더로만', async () => {
    const fetchImpl = vi.fn(async () => claudeResponse('3년 이상 운영한 임대 매장이므로 대상입니다.'))
    await explainWithClaude(req(), { apiKey: 'sk-test', model: undefined }, fetchImpl)
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://api.anthropic.com/v1/messages')
    const headers = init.headers as Record<string, string>
    expect(headers['x-api-key']).toBe('sk-test')
    expect(headers['anthropic-version']).toBe('2026-10-21')
    expect(headers['anthropic-beta']).toBe('server-side-fallback-2026-07-01')
    const body = JSON.parse(init.body as string)
    expect(body).toMatchObject({ model: 'claude-opus-5-5', output_config: { effort: 'low' }, fallbacks: 'default' })
    expect(body.max_tokens).toBeLessThanOrEqual(1024)
    expect(init.body).not.toContain('sk-test')
    expect(body.messages[0].content).toBe(explainUserMessage(req()))
  })

  it('같은 입력은 캐시에서 (동시에 들어와도 한 번만 호출)', async () => {
    const fetchImpl = vi.fn(async () => claudeResponse('3년 이상 운영한 임대 매장이므로 대상입니다.'))
    const env = { apiKey: 'k', model: undefined }
    const [a, b] = await Promise.all([explainWithClaude(req(), env, fetchImpl), explainWithClaude(req(), env, fetchImpl)])
    const c = await explainWithClaude(req(), env, fetchImpl)
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    expect(a).toEqual({ ok: true, text: '3년 이상 운영한 임대 매장이므로 대상입니다.' })
    expect(b).toEqual(a)
    expect(c).toEqual(a)
  })

  it('판정과 모순되면 inconsistent (캐시해서 다시 부르지 않음)', async () => {
    const fetchImpl = vi.fn(async () => claudeResponse('대상입니다.'))
    const env = { apiKey: 'k', model: undefined }
    const bad = req({ verdict: 'ineligible' })
    expect(await explainWithClaude(bad, env, fetchImpl)).toEqual({ ok: false, reason: 'inconsistent' })
    await explainWithClaude(bad, env, fetchImpl)
    expect(fetchImpl).toHaveBeenCalledTimes(1)
  })

  it('거절·잘림·HTTP 오류·네트워크 오류는 api-error, 캐시하지 않아 다음에 다시 시도', async () => {
    const env = { apiKey: 'k', model: undefined }
    const refusal = vi.fn(async () => claudeResponse('', 'refusal'))
    expect(await explainWithClaude(req(), env, refusal)).toEqual({ ok: false, reason: 'api-error' })
    expect(await explainWithClaude(req(), env, async () => claudeResponse('대상', 'max_tokens'))).toEqual({ ok: false, reason: 'api-error' })
    expect(await explainWithClaude(req(), env, async () => new Response('{}', { status: 529 }))).toEqual({ ok: false, reason: 'api-error' })
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(
      await explainWithClaude(req(), env, async () => {
        throw new Error('offline')
      }),
    ).toEqual({ ok: false, reason: 'api-error' })
    expect(refusal).toHaveBeenCalledTimes(1)
  })

  it('ANTHROPIC_MODEL로 모델을 바꾸면 대체 모델 옵션은 그 모델이 받을 때만', () => {
    expect(buildExplainBody(req(), 'claude-haiku-5-5')).not.toHaveProperty('fallbacks')
  })
})

describe('POST /api/support/explain', () => {
  const post = (body: string) => POST(new Request('http://localhost/api/support/explain', { method: 'POST', body }))
  let savedKey: string | undefined
  beforeEach(() => {
    savedKey = process.env.ANTHROPIC_API_KEY
    delete process.env.ANTHROPIC_API_KEY
    clearExplainCache()
  })
  afterEach(() => {
    if (savedKey !== undefined) process.env.ANTHROPIC_API_KEY = savedKey
  })

  it('키가 없으면 200 { ok: false, reason: missing-key } (화면은 템플릿)', async () => {
    const res = await post(JSON.stringify(req()))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: false, reason: 'missing-key' })
  })

  it('형식이 틀리면 400, 너무 크면 413', async () => {
    expect((await post('not json')).status).toBe(400)
    expect((await post(JSON.stringify({ ...req(), businessNumber: '1' }))).status).toBe(400)
    expect((await post('x'.repeat(EXPLAIN_LIMITS.bodyChars + 1))).status).toBe(413)
  })
})

describe('explain — 화면이 부르는 함수', () => {
  beforeEach(() => resetExplainer())
  const match: ProgramMatch = eligibleMatch()
  const template = explainVerdict(match, program())
  const json = (data: unknown) => new Response(JSON.stringify(data), { status: 200 })

  it('AI 문장을 받으면 ai', async () => {
    const fetchImpl = vi.fn(async () => json({ ok: true, text: '4년 운영한 임대 매장이라 대상입니다.' }))
    expect(await explain(match, program(), { fetchImpl })).toEqual({ text: '4년 운영한 임대 매장이라 대상입니다.', source: 'ai' })
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('/api/support/explain')
    expect(JSON.parse(init.body as string)).toEqual(toExplainRequest(match, program()))
  })

  it('키가 없으면 템플릿, 그 뒤로는 요청하지 않는다', async () => {
    const fetchImpl = vi.fn(async () => json({ ok: false, reason: 'missing-key' }))
    expect(await explain(match, program(), { fetchImpl })).toEqual({ text: template, source: 'template' })
    const other = matchProgram(demolition, diagnosis(), {}, TODAY)
    expect((await explain(other, demolition, { fetchImpl })).source).toBe('template')
    expect(fetchImpl).toHaveBeenCalledTimes(1)
  })

  it('서버가 준 문장도 판정과 모순되면 템플릿', async () => {
    const ineligible = matchProgram(program(), diagnosis({ isLeased: false }), {}, TODAY)
    expect(ineligible.verdict).toBe('ineligible')
    const fetchImpl = vi.fn(async () => json({ ok: true, text: '임대 매장이라 대상입니다.' }))
    expect(await explain(ineligible, program(), { fetchImpl })).toEqual({
      text: explainVerdict(ineligible, program()),
      source: 'template',
    })
  })

  it('같은 입력은 한 번만 요청, 네트워크 오류는 템플릿이고 다음에 다시 시도', async () => {
    const ok = vi.fn(async () => json({ ok: true, text: '4년 운영한 임대 매장이라 대상입니다.' }))
    await Promise.all([explain(match, program(), { fetchImpl: ok }), explain(match, program(), { fetchImpl: ok })])
    expect(ok).toHaveBeenCalledTimes(1)

    resetExplainer()
    const offline = vi.fn(async () => {
      throw new Error('offline')
    })
    expect((await explain(match, program(), { fetchImpl: offline })).source).toBe('template')
    await explain(match, program(), { fetchImpl: offline })
    expect(offline).toHaveBeenCalledTimes(2)
  })
})
