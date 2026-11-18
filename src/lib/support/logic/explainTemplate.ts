/**
 * 판정 이유 문장 (순수 함수, 템플릿).
 * 화면의 조건별 이유에 쓰고, 나중에 AI 설명이 실패했을 때 대체 문장으로도 쓴다.
 *
 * 예) '✔ 사업 운영 기간 3년 (조건: 1년 이상)'
 *     '✘ 노란우산공제 미가입 (조건: 가입)'
 *     "? 자영업자 고용보험 가입 여부를 입력하지 않았거나 '모름'으로 답했어요"
 *     '⏳ 폐업하면 만족해요: 폐업 진행 상태 폐업 예정 (조건: 폐업 완료)'
 */
import type { EligibilityRule, ProgramMatch, RuleResult, SupportProgram } from '../data/types'
import { FIELD_META } from './fieldMeta'
import { withEulReul } from './format'

export const MARKS = { pass: '✔', fail: '✘', unknown: '?', afterClosure: '⏳', manual: '!' } as const

/** 조건 부분 문구 (예: gte 1 → '1년 이상', in → '서울특별시·경기도 중 하나') */
export function describeCondition(rule: EligibilityRule): string {
  const { format } = FIELD_META[rule.field]
  switch (rule.op) {
    case 'eq':
      return format(rule.value)
    case 'neq':
      return `${format(rule.value)} 아님`
    case 'gte':
      return `${format(rule.value)} 이상`
    case 'lte':
      return `${format(rule.value)} 이하`
    case 'in':
      return `${rule.value.map(format).join('·')} 중 하나`
    case 'exists':
      return rule.value ? '입력 필요' : '해당 없어야 함'
  }
}

/**
 * 조건 하나의 판정 이유.
 * @param rule 원래 조건. 없으면(지역 공고 조건 등) 결과의 label을 조건으로 쓴다
 */
export function explainRuleResult(result: RuleResult, rule?: EligibilityRule): string {
  const meta = rule ? FIELD_META[rule.field] : undefined
  const condition = rule ? describeCondition(rule) : result.label

  if (result.status === 'unknown' || result.userValue === null) {
    const what = meta?.askName ?? result.label
    const reason = meta?.allowsUnknownAnswer ? "입력하지 않았거나 '모름'으로 답했어요" : '입력하지 않았어요'
    return `${MARKS.unknown} ${withEulReul(what)} ${reason}`
  }

  const name = meta?.name ?? result.label
  const value = meta ? meta.format(result.userValue) : String(result.userValue)
  if (result.status === 'afterClosure') return `${MARKS.afterClosure} 폐업하면 만족해요: ${name} ${value} (조건: ${condition})`
  const mark = result.status === 'pass' ? MARKS.pass : MARKS.fail
  return `${mark} ${name} ${value} (조건: ${condition})`
}

/** 진단으로 판정할 수 없는 조건 원문 */
export function explainUnmapped(text: string): string {
  return `${MARKS.manual} ${text} (직접 확인하세요)`
}

/** 판정 한 줄 요약 */
export function explainVerdict(match: ProgramMatch, program: SupportProgram): string {
  const fails = match.ruleResults.filter((r) => r.status === 'fail').length
  const unknowns = match.ruleResults.filter((r) => r.status === 'unknown').length
  const afterClosure = match.ruleResults.some((r) => r.status === 'afterClosure')
  const manual = program.unmappedConditions.length
  switch (match.verdict) {
    case 'eligible':
      return '확인한 조건을 모두 만족해요.'
    case 'ineligible':
      return `맞지 않는 조건이 ${fails}개 있어요.`
    case 'check': {
      const parts = [
        unknowns > 0 && `정보가 더 필요한 조건 ${unknowns}개`,
        manual > 0 && `직접 확인할 조건 ${manual}개`,
      ].filter(Boolean)
      const sentences = [
        afterClosure && '폐업하면 신청할 수 있어요.',
        parts.length > 0 && `${parts.join(', ')}가 있어요.`,
      ].filter(Boolean)
      return sentences.length > 0 ? sentences.join(' ') : '모집이 시작되면 다시 확인해 주세요.'
    }
  }
}

/** 제도 하나의 판정 이유 전체 (조건별 이유 + 직접 확인할 조건) */
export function explainMatch(match: ProgramMatch, program: SupportProgram): string[] {
  const rules = new Map(program.rules.map((rule) => [rule.id, rule]))
  return [
    ...match.ruleResults.map((result) => explainRuleResult(result, rules.get(result.ruleId))),
    ...program.unmappedConditions.map(explainUnmapped),
  ]
}
