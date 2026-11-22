/**
 * AI 추천 이유 설명 — 주고받는 형식·검증·지시문·모순 검사 (순수 함수, 서버·브라우저 공용).
 *
 * 개인정보를 줄이기 위해 판정 결과만 보낸다: 제도 이름, 판정(verdict), 조건 라벨, 조건별 상태, 판정에 쓴 값(표시 문구).
 * 사업자등록번호·상호·폐업일 같은 진단 정보 원본은 보내지 않는다 (조건에 쓰인 값만, 그것도 '3년'·'임차' 같은 표시 문구로).
 * 서버(라우트)는 같은 형식만 받는다 — 모르는 키가 있거나 크기를 넘으면 거절한다.
 */
import type { ProgramMatch, ProgramVerdict, RuleStatus, SupportProgram } from '../data/types'
import { describeCondition } from './explainTemplate'
import { FIELD_META } from './fieldMeta'

/** 조건 하나의 판정 (manual: 진단 정보로 판정할 수 없어 사용자가 직접 확인할 조건) */
export type ExplainConditionStatus = RuleStatus | 'manual'

export interface ExplainCondition {
  /** 조건 (예: '사업 운영 기간 1년 이상') */
  label: string
  status: ExplainConditionStatus
  /** 판정에 쓴 사용자 값의 표시 문구 (예: '3년', '임차'). 모르면 null */
  userValue: string | null
}

export interface ExplainRequest {
  programName: string
  verdict: ProgramVerdict
  conditions: ExplainCondition[]
}

export type ExplainFailReason = 'missing-key' | 'invalid-request' | 'api-error' | 'inconsistent' | 'empty'

export type ExplainResponse = { ok: true; text: string } | { ok: false; reason: ExplainFailReason }

/* ───────── 크기 제한 ───────── */

export const EXPLAIN_LIMITS = {
  /** 요청 본문 전체 (바이트, 대략) */
  bodyChars: 6000,
  programName: 100,
  conditions: 30,
  label: 200,
  userValue: 100,
  /** AI 문장 최대 길이 (글자) */
  answer: 300,
} as const

const VERDICTS: readonly ProgramVerdict[] = ['eligible', 'check', 'ineligible']
const STATUSES: readonly ExplainConditionStatus[] = ['pass', 'fail', 'unknown', 'afterClosure', 'manual']

/* ───────── 판정 결과 → 요청 ───────── */

/** 화면의 판정 결과로 요청을 만든다 (판정에 쓴 값만, 표시 문구로) */
export function toExplainRequest(match: ProgramMatch, program: SupportProgram): ExplainRequest {
  const rules = new Map(program.rules.map((rule) => [rule.id, rule]))
  const conditions: ExplainCondition[] = match.ruleResults.map((result) => {
    const rule = rules.get(result.ruleId)
    const meta = rule ? FIELD_META[rule.field] : undefined
    const label = rule ? `${meta?.name ?? rule.label} ${describeCondition(rule)}` : result.label
    const userValue =
      result.userValue === null ? null : meta ? meta.format(result.userValue) : String(result.userValue)
    return { label: clip(label, EXPLAIN_LIMITS.label), status: result.status, userValue: userValue && clip(userValue, EXPLAIN_LIMITS.userValue) }
  })
  for (const text of program.unmappedConditions)
    conditions.push({ label: clip(text, EXPLAIN_LIMITS.label), status: 'manual', userValue: null })
  return {
    programName: clip(program.name, EXPLAIN_LIMITS.programName),
    verdict: match.verdict,
    conditions: conditions.slice(0, EXPLAIN_LIMITS.conditions),
  }
}

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

/** 같은 입력인지 비교하는 키 (키 순서를 고정한 JSON) */
export function explainCacheKey(req: ExplainRequest): string {
  return JSON.stringify([
    req.programName,
    req.verdict,
    req.conditions.map((c) => [c.label, c.status, c.userValue]),
  ])
}

/* ───────── 요청 검증 (서버) ───────── */

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const hasOnlyKeys = (o: Record<string, unknown>, keys: readonly string[]) => Object.keys(o).every((k) => keys.includes(k))
const isText = (v: unknown, max: number): v is string => typeof v === 'string' && v.trim().length > 0 && v.length <= max

/** 서버가 받은 본문 검사. 정해진 키 외의 값(개인정보 등)이 있거나 크기를 넘으면 null */
export function parseExplainRequest(body: unknown): ExplainRequest | null {
  if (!isObj(body) || !hasOnlyKeys(body, ['programName', 'verdict', 'conditions'])) return null
  const { programName, verdict, conditions } = body
  if (!isText(programName, EXPLAIN_LIMITS.programName)) return null
  if (!(VERDICTS as readonly unknown[]).includes(verdict)) return null
  if (!Array.isArray(conditions) || conditions.length > EXPLAIN_LIMITS.conditions) return null
  const parsed: ExplainCondition[] = []
  for (const c of conditions) {
    if (!isObj(c) || !hasOnlyKeys(c, ['label', 'status', 'userValue'])) return null
    if (!isText(c.label, EXPLAIN_LIMITS.label)) return null
    if (!(STATUSES as readonly unknown[]).includes(c.status)) return null
    if (!(c.userValue === null || isText(c.userValue, EXPLAIN_LIMITS.userValue))) return null
    parsed.push({ label: c.label, status: c.status as ExplainConditionStatus, userValue: c.userValue as string | null })
  }
  return { programName, verdict: verdict as ProgramVerdict, conditions: parsed }
}

/* ───────── 지시문 ───────── */

export const EXPLAIN_SYSTEM_PROMPT = `너는 폐업을 준비하는 소상공인에게 지원제도 판정 이유를 설명하는 도우미다.
판정은 이미 끝났다. 판정 결과를 바꾸거나 새 조건을 추가하지 말고, 주어진 조건 결과만 사용자 상황에 맞는 쉬운 한국어 문장 1~2개로 설명한다.
확인 필요인 경우 무엇을 확인하면 되는지 알려 준다.

규칙
- 문장 1~2개, 합쳐서 150자 이내. 설명 문장만 쓴다 (인사, 머리말, 목록, 따옴표, 마크다운 없이).
- 금액·날짜·기관처럼 주어지지 않은 정보는 쓰지 않는다.
- 판정이 '해당 없음'이면 맞지 않는 조건을 이유로 들고, 대상이라고 말하지 않는다.
- 판정이 '확인 필요'면 대상이라고 단정하지 않는다. 정보가 없는 조건(모름)이나 직접 확인할 조건 중 중요한 것을 짚어 준다.
  폐업 후에 만족하는 조건이 있으면 폐업한 뒤 신청할 수 있다고 알려 준다.
- 판정이 '받을 수 있음'이면 만족한 조건을 근거로 대상이라고 설명한다.

예시
- 받을 수 있음: 3년 이상 운영한 임대 매장이므로 점포 철거비 지원 대상입니다.
- 확인 필요: 자영업자 고용보험 가입 여부가 확인되지 않아 실업급여는 확인이 필요합니다. 가입 여부를 입력해 주세요.`

const VERDICT_TEXT: Record<ProgramVerdict, string> = { eligible: '받을 수 있음', check: '확인 필요', ineligible: '해당 없음' }
const STATUS_TEXT: Record<ExplainConditionStatus, string> = {
  pass: '만족',
  fail: '맞지 않음',
  unknown: '모름(정보 없음)',
  afterClosure: '폐업하면 만족',
  manual: '직접 확인 필요',
}

/** 사용자 메시지 (판정 결과를 글로) */
export function explainUserMessage(req: ExplainRequest): string {
  const lines = req.conditions.map(
    (c) => `- ${c.label}: ${STATUS_TEXT[c.status]}${c.userValue ? ` (사용자: ${c.userValue})` : ''}`,
  )
  return [
    `제도: ${req.programName}`,
    `판정: ${VERDICT_TEXT[req.verdict]}`,
    '조건별 판정:',
    ...(lines.length > 0 ? lines : ['- (조건 없음)']),
  ].join('\n')
}

/* ───────── 모순 검사 ───────── */

/** 대상이라고 단정하는 표현 */
const AFFIRM = /(대상입니다|대상이에요|대상이 됩니다|해당됩니다|해당돼요|받을 수 있습니다|받을 수 있어요|자격이 있)/
/** 대상이 아니라고 단정하는 표현 */
const DENY = /(대상이 아닙|대상이 아니에요|대상에서 제외|받을 수 없|해당되지 않|해당하지 않|자격이 없|신청할 수 없)/
/** 확인 필요 설명에 있어야 하는 말 (무엇을 확인할지, 또는 폐업 후 신청) */
const CHECK_HINT = /(확인|입력|알려|필요|폐업하면|폐업 후|폐업한 뒤|폐업 뒤)/

/** '폐업하면 받을 수 있어요'처럼 폐업 뒤를 조건으로 붙인 긍정 */
const AFTER_CLOSURE_AFFIRM = /(폐업하면|폐업 후에?|폐업한 뒤에?|폐업 뒤에?)[^.!?]*(대상|받을 수 있|신청할 수 있)/

/**
 * AI 문장이 판정과 모순되지 않는지. 모순이면 화면은 템플릿 문장을 쓴다.
 * - 해당 없음: 대상이라고 말하면 안 된다
 * - 받을 수 있음: 대상이 아니라고 말하면 안 된다
 * - 확인 필요: 대상이라고 단정하거나 아니라고 단정하면 안 되고, 무엇을 확인할지(또는 폐업 후 신청)를 말해야 한다.
 *   단, '폐업하면 만족' 조건이 있으면 '폐업하면 받을 수 있어요'처럼 폐업 뒤를 붙인 긍정은 괜찮다
 * 길이(300자)·문장 수(3개 이하)·빈 문장도 검사한다.
 */
export function isConsistentExplanation(text: string, req: Pick<ExplainRequest, 'verdict' | 'conditions'>): boolean {
  const t = text.trim()
  if (!t || t.length > EXPLAIN_LIMITS.answer) return false
  const sentences = t.split(/(?<=[.!?。])\s+/).filter(Boolean)
  if (sentences.length > 3) return false
  switch (req.verdict) {
    case 'ineligible':
      return !AFFIRM.test(t)
    case 'eligible':
      return !DENY.test(t)
    case 'check': {
      if (DENY.test(t) || !CHECK_HINT.test(t)) return false
      const hasAfterClosure = req.conditions.some((c) => c.status === 'afterClosure')
      const affirm = hasAfterClosure ? t.replace(new RegExp(AFTER_CLOSURE_AFFIRM.source, 'g'), '') : t
      return !AFFIRM.test(affirm)
    }
  }
}

/** AI 응답 문장 정리 (앞뒤 공백·따옴표·마크다운 기호 제거, 줄바꿈은 공백으로) */
export function cleanExplanation(text: string): string {
  return text
    .replace(/[*_`#>]/g, '')
    .replace(/^\s*[-•]\s*/gm, '')
    .replace(/\s*\n+\s*/g, ' ')
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
    .trim()
}
