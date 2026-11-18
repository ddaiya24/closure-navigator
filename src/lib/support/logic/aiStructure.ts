/**
 * 공고문 → SupportProgram 구조화용 지시문·도구 스키마·검증 (순수 함수).
 * scripts/support/structure-announcements.mjs가 Node에서 이 파일을 바로 불러 쓴다
 * (Node는 타입 표기만 지우고 실행하므로, 이 파일은 실행 시점의 import가 없어야 한다 — 타입 import만 쓴다).
 *
 * AI가 뽑은 결과는 그대로 믿지 않는다:
 * - 조건(rules)은 허용 필드·허용 비교 방식·값 형식이 맞고, 근거 문장(evidence)이 원문에 실제로 있어야 남긴다
 * - 금액도 근거 문장이 원문에 있어야 남기고, 없으면 null
 * - 통과한 결과도 origin 'ai-structured', needsReview true (사람이 검토해야 함)
 */
import type { EligibilityField, EligibilityRule, RuleOp, SupportCategory, SupportProgram } from '../data/types'
import type { Announcement } from './announcements'

export const RULE_OPS: readonly RuleOp[] = ['eq', 'neq', 'gte', 'lte', 'in', 'exists']
export const SUPPORT_CATEGORIES: readonly SupportCategory[] = ['closure', 'reemployment', 'restartup', 'livelihood', 'local']
export const STRUCTURE_TOOL_NAME = 'record_support_program'

/* ───────── 지시문 ───────── */

export const STRUCTURE_SYSTEM_PROMPT = `너는 한국 소상공인 폐업 지원 공고문을 정해진 형식으로 정리하는 도우미다.
정리한 결과는 폐업을 준비하는 소상공인에게 "받을 수 있는 지원"을 안내하는 데 쓰이고, 사람이 다시 검토한다.
결과는 반드시 ${STRUCTURE_TOOL_NAME} 도구로 한 번 기록한다.

원칙
1. 공고문에 적힌 내용만 추출한다. 공고문에 없는 항목은 null 또는 빈 배열로 둔다. 조건·금액·서류를 추측해서 만들지 않는다.
2. rules에는 아래 "진단 필드"로 그대로 표현할 수 있는 조건만 넣는다.
   진단 필드로 표현할 수 없는 조건(특정 업종 제외, 신용 상태, 체납 여부, 나이, 폐업일 범위 등)은 rules가 아니라
   unmappedConditions에 공고문 문장 그대로 넣는다. 애매하면 unmappedConditions에 넣는다.
3. 각 조건(rules, unmappedConditions)과 금액(maxAmount, perPyeong)에는 근거가 된 공고문 문장을 evidence로 짧게 붙인다.
   evidence는 공고문에 있는 글자를 그대로 복사한다 (고쳐 쓰거나 요약하지 않는다). 근거를 붙일 수 없으면 그 항목을 넣지 않는다.
4. 금액은 원 단위 정수로 쓴다 (예: 600만 원 → 6000000). 여러 금액이 있으면 최대 지원 금액만 maxAmount로 쓴다.
5. 의사·의지를 나타내는 표현(예: '취업 의사가 있는', '재취업 활동을 할 것', '재창업 의지')은 rules로 바꾸지 않는다.
   afterPlan 같은 진단 필드로 옮기지 말고 unmappedConditions에 공고문 문장 그대로 넣는다.
6. 신청 시점이나 절차(예: '폐업 후 고용센터에 신청', '온라인으로 접수')는 자격 조건이 아니다. rules나 unmappedConditions에 넣지 않고,
   절차는 apply.steps에 쓴다.

진단 필드 (field: 값)
- industry: 'restaurant'(식당·카페) | 'beauty'(미용실) | 'retail'(소매점) | 'online'(온라인판매) | 'service'(서비스) | 'other'
- businessType: 'individual'(개인) | 'corporation'(법인)
- taxType: 'general'(일반과세자) | 'simplified'(간이과세자) | 'exempt'(면세사업자)
- isLicensedIndustry: true | false (허가·신고 업종)
- operatingYears: 숫자 (사업 운영 기간, 꽉 찬 년 수. '60일 이상'처럼 년으로 표현할 수 없으면 unmappedConditions)
- isLeased: true | false (임차 사업장)
- storeType: 'store'(점포) | 'nonStore'(무점포·온라인)
- employeeCount: 숫자 (직원 수)
- businessLoan: 'none' | 'policy'(정책자금) | 'bank'
- afterPlan: 'reemployment'(재취업) | 'restartup'(재창업) | 'undecided'
- enrolledPrograms.yellowUmbrella / enrolledPrograms.selfEmployedInsurance / enrolledPrograms.industrialAccidentInsurance: true | false
- region: '전국' | 시·도 이름(예: '서울특별시') | '시·도 시·군·구'(예: '서울특별시 마포구')
- storeAreaPyeong: 숫자 (매장 전용면적, 평)
- annualSales: 숫자 (연 매출, 원)
- closureStatus: 'planned'(폐업 예정) | 'closed'(폐업 완료)

비교 방식 (op): eq 같음, neq 다름, gte 이상(숫자), lte 이하(숫자), in 목록 중 하나(배열), exists 값이 있어야 함(true)/없어야 함(false)

stageId (폐업 로드맵에서 이 지원을 신청할 단계): decide(결정과 준비), lease(임대차 정리), staff(직원 정리),
contracts(각종 계약 해지), disposal(재고와 집기 처분), demolition(철거와 원상복구), report(폐업 신고), tax(세금 마무리), after(폐업 이후)
category: closure(폐업 정리) | reemployment(재취업) | restartup(재창업) | livelihood(생계) | local(지자체 사업)`

/** 공고 하나 → 사용자 메시지 (evidence 검사에 쓰는 원문과 같은 글자) */
export function announcementSourceText(a: Announcement): string {
  const period = a.recruitStart || a.recruitEnd ? `${a.recruitStart ?? ''} ~ ${a.recruitEnd ?? ''}` : '공고 참고'
  return [`공고명: ${a.title}`, `소관기관: ${a.agency}`, `접수 기간: ${period}`, `사업 개요:`, a.bodyText].join('\n')
}

export function announcementPrompt(a: Announcement): string {
  return `다음 공고문을 정리해 ${STRUCTURE_TOOL_NAME} 도구로 기록해 줘.\n\n<공고문>\n${announcementSourceText(a)}\n</공고문>`
}

/* ───────── 도구 스키마 (strict) ───────── */

const nullable = (schema: object) => ({ anyOf: [schema, { type: 'null' }] })
const scalar = { anyOf: [{ type: 'string' }, { type: 'number' }, { type: 'boolean' }] }
const obj = (properties: Record<string, object>) => ({
  type: 'object',
  additionalProperties: false,
  required: Object.keys(properties),
  properties,
})

/** strict 도구 정의 (Messages API tools 항목). 모든 객체는 additionalProperties: false, 모든 속성 required */
export function buildStructureTool(allowedFields: readonly string[], stageIds: readonly string[]) {
  return {
    name: STRUCTURE_TOOL_NAME,
    description:
      '공고문에서 추출한 지원제도 하나를 기록한다. 공고문에 없는 값은 null 또는 빈 배열. 조건과 금액에는 공고문 문장을 그대로 복사한 evidence를 붙인다.',
    strict: true,
    input_schema: obj({
      name: { type: 'string', description: '지원사업 이름' },
      provider: nullable({ type: 'string', description: '운영 기관' }),
      category: { enum: [...SUPPORT_CATEGORIES] },
      stageId: { enum: [...stageIds] },
      rules: {
        type: 'array',
        items: obj({
          id: { type: 'string', description: '영문 소문자와 하이픈 (예: operating-1year)' },
          field: { enum: [...allowedFields] },
          op: { enum: [...RULE_OPS] },
          value: { anyOf: [...scalar.anyOf, { type: 'array', items: scalar }] },
          label: { type: 'string', description: '사람이 읽는 조건 (예: 사업 운영 기간 1년 이상)' },
          evidence: { type: 'string', description: '근거 공고문 문장 (원문 그대로)' },
        }),
      },
      unmappedConditions: {
        type: 'array',
        items: obj({ text: { type: 'string' }, evidence: { type: 'string' } }),
      },
      benefit: obj({
        summary: { type: 'string', description: '지원 내용 한두 문장' },
        maxAmount: nullable({ type: 'number' }),
        maxAmountEvidence: nullable({ type: 'string' }),
        perPyeong: nullable({ type: 'number' }),
        perPyeongEvidence: nullable({ type: 'string' }),
      }),
      apply: obj({
        where: nullable({ type: 'string', description: '신청처' }),
        steps: { type: 'array', items: { type: 'string' } },
        documents: { type: 'array', items: { type: 'string' } },
      }),
      region: nullable(obj({ value: { type: 'string' }, evidence: { type: 'string' } })),
    }),
  }
}

/* ───────── 검증 ───────── */

export interface StructuredEvidence {
  rules: Record<string, string>
  unmappedConditions: { text: string; evidence: string }[]
  maxAmount: string | null
  perPyeong: string | null
  region: string | null
}

export interface StructureValidation {
  /** 검증을 통과한 지원제도. 통째로 버려야 하면 null */
  program: SupportProgram | null
  evidence: StructuredEvidence
  /** 버린 항목과 이유 (로그용) */
  dropped: string[]
}

export interface StructureContext {
  allowedFields: readonly string[]
  stageIds: readonly string[]
  /** 확인일 (YYYY-MM-DD) */
  today: string
}

/** 공백·따옴표 차이를 무시하고 비교하기 위한 정규화 */
function squash(text: string): string {
  return text.replace(/[\s"'“”‘’「」『』]/g, '')
}

/** evidence가 원문에 실제로 있는지 (2글자 이상, 공백 차이는 무시) */
export function evidenceInSource(evidence: unknown, source: string): evidence is string {
  if (typeof evidence !== 'string') return false
  const e = squash(evidence)
  return e.length >= 2 && squash(source).includes(e)
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const isScalar = (v: unknown): v is string | number | boolean =>
  typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v)) || typeof v === 'boolean'
const isAmount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0

/** op에 맞는 value인지 (EligibilityRule 타입 규칙과 같다) */
function toRule(raw: Record<string, unknown>, ctx: StructureContext): EligibilityRule | string {
  const { id, field, op, value, label } = raw
  if (!isStr(id) || !id.trim() || !isStr(label) || !label.trim()) return 'id·label 없음'
  if (!isStr(field) || !ctx.allowedFields.includes(field)) return `허용되지 않은 필드 '${String(field)}'`
  if (!isStr(op) || !(RULE_OPS as readonly string[]).includes(op)) return `허용되지 않은 비교 방식 '${String(op)}'`
  const base = { id: id.trim(), field: field as EligibilityField, label: label.trim() }
  switch (op) {
    case 'eq':
    case 'neq':
      return isScalar(value) ? { ...base, op, value } : 'eq/neq 값 형식 불일치'
    case 'gte':
    case 'lte':
      return typeof value === 'number' && Number.isFinite(value) ? { ...base, op, value } : 'gte/lte는 숫자만'
    case 'in':
      return Array.isArray(value) && value.length > 0 && value.every(isScalar) ? { ...base, op, value } : 'in은 값 목록만'
    case 'exists':
      return typeof value === 'boolean' ? { ...base, op, value } : 'exists는 true/false만'
  }
  return '알 수 없는 비교 방식'
}

/**
 * AI 도구 입력 → 검증한 SupportProgram.
 * 스키마에 맞지 않으면 program: null. 조건·금액·지역은 근거 문장이 원문에 없으면 버린다.
 */
export function validateStructuredOutput(input: unknown, a: Announcement, ctx: StructureContext): StructureValidation {
  const dropped: string[] = []
  const evidence: StructuredEvidence = { rules: {}, unmappedConditions: [], maxAmount: null, perPyeong: null, region: null }
  const fail = (reason: string): StructureValidation => ({ program: null, evidence, dropped: [...dropped, `[공고 전체] ${reason}`] })
  const source = announcementSourceText(a)

  if (!a.url.startsWith('https://')) return fail('원문 링크가 없음')
  if (!isObj(input)) return fail('스키마 불일치: 객체가 아님')
  const { name, provider, category, stageId, rules, unmappedConditions, benefit, apply, region } = input
  if (!isStr(name) || !name.trim()) return fail('스키마 불일치: name')
  if (!isStr(category) || !(SUPPORT_CATEGORIES as readonly string[]).includes(category)) return fail('스키마 불일치: category')
  if (!isStr(stageId) || !ctx.stageIds.includes(stageId)) return fail('스키마 불일치: stageId')
  if (!Array.isArray(rules) || !Array.isArray(unmappedConditions)) return fail('스키마 불일치: rules/unmappedConditions')
  if (!isObj(benefit) || !isStr(benefit.summary)) return fail('스키마 불일치: benefit')
  if (!isObj(apply) || !Array.isArray(apply.steps) || !Array.isArray(apply.documents)) return fail('스키마 불일치: apply')

  // 조건: 형식 → 근거 순으로 검사, id는 겹치지 않게
  const kept: EligibilityRule[] = []
  for (const raw of rules) {
    if (!isObj(raw)) {
      dropped.push('[조건] 객체가 아님')
      continue
    }
    const rule = toRule(raw, ctx)
    const label = isStr(raw.label) ? raw.label : '?'
    if (typeof rule === 'string') {
      dropped.push(`[조건] ${label}: ${rule}`)
      continue
    }
    if (!evidenceInSource(raw.evidence, source)) {
      dropped.push(`[조건] ${label}: 근거 문장이 원문에 없음 (${String(raw.evidence)})`)
      continue
    }
    if (kept.some((r) => r.id === rule.id)) rule.id = `${rule.id}-${kept.length + 1}`
    kept.push(rule)
    evidence.rules[rule.id] = raw.evidence as string
  }

  const unmapped: string[] = []
  for (const raw of unmappedConditions) {
    if (!isObj(raw) || !isStr(raw.text) || !raw.text.trim()) {
      dropped.push('[직접 확인 조건] 형식 불일치')
      continue
    }
    if (!evidenceInSource(raw.evidence, source)) {
      dropped.push(`[직접 확인 조건] ${raw.text}: 근거 문장이 원문에 없음`)
      continue
    }
    unmapped.push(raw.text.trim())
    evidence.unmappedConditions.push({ text: raw.text.trim(), evidence: raw.evidence })
  }

  const amount = (value: unknown, ev: unknown, label: string): number | null => {
    if (value === null || value === undefined) return null
    if (!isAmount(value)) {
      dropped.push(`[금액] ${label}: 숫자가 아님`)
      return null
    }
    if (!evidenceInSource(ev, source)) {
      dropped.push(`[금액] ${label} ${value}: 근거 문장이 원문에 없음`)
      return null
    }
    return Math.round(value)
  }
  const maxAmount = amount(benefit.maxAmount, benefit.maxAmountEvidence, '최대 금액')
  if (maxAmount !== null) evidence.maxAmount = benefit.maxAmountEvidence as string
  const perPyeong = amount(benefit.perPyeong, benefit.perPyeongEvidence, '평당 금액')
  if (perPyeong !== null) evidence.perPyeong = benefit.perPyeongEvidence as string

  let programRegion: string | undefined
  if (isObj(region) && isStr(region.value) && region.value.trim()) {
    if (evidenceInSource(region.evidence, source)) {
      programRegion = region.value.trim()
      evidence.region = region.evidence as string
    } else dropped.push(`[지역] ${region.value}: 근거 문장이 원문에 없음`)
  }

  const program: SupportProgram = {
    id: `bizinfo-${a.id}`,
    name: name.trim(),
    provider: (isStr(provider) && provider.trim()) || a.agency || '공고 원문 참고',
    category: category as SupportCategory,
    rules: kept,
    unmappedConditions: unmapped,
    benefit: { summary: benefit.summary.trim() || a.title, maxAmount, perPyeong },
    timing: { stageId: stageId as SupportProgram['timing']['stageId'], title: `${name.trim()} 신청하기` },
    apply: {
      where: (isStr(apply.where) && apply.where.trim()) || '공고 원문 참고',
      url: a.url,
      steps: apply.steps.filter(isStr).map((s) => s.trim()).filter(Boolean),
      documents: apply.documents.filter(isStr).map((s) => s.trim()).filter(Boolean),
    },
    basis: { asOf: ctx.today, sourceUrl: a.url, sourceTitle: a.title },
    origin: 'ai-structured',
    needsReview: true,
  }
  // 접수 기간은 AI가 아니라 기업마당 응답의 날짜를 쓴다
  if (a.recruitStart && a.recruitEnd) program.recruitPeriod = { start: a.recruitStart, end: a.recruitEnd }
  else program.recruitNote = '공고 원문에서 접수 기간을 확인해 주세요'
  if (programRegion) program.region = programRegion

  return { program, evidence, dropped }
}

/* ───────── 저장 형식 ───────── */

export interface StructuredAnnouncement {
  /** 기업마당 공고 ID */
  announcementId: string
  /** 구조화한 날짜 (YYYY-MM-DD) */
  structuredAt: string
  /** 사용한 모델 */
  model: string
  program: SupportProgram
  evidence: StructuredEvidence
  /** 검증에서 버린 항목 (사람이 검토할 때 참고) */
  dropped: string[]
}

export interface StructuredAnnouncementsFile {
  version: 1
  items: StructuredAnnouncement[]
}
