/**
 * 추가 질문 고르기 (순수 함수).
 * 'check' 판정을 줄이는 데 필요한 질문만 보여 준다.
 */
import type { EligibilityField, ProgramMatch, SupportExtraInfo } from '../data/types'
import { EXTRA_RULE_FIELDS } from '../data/types'

export type ExtraField = (typeof EXTRA_RULE_FIELDS)[number]

export interface ExtraQuestionPlan {
  /** 이 화면에서 바로 답할 수 있는 추가 질문 (EXTRA_RULE_FIELDS 순서) */
  extraFields: ExtraField[]
  /** 진단 정보에서 답해야 하는 항목 (예: 가입 여부 '모름') */
  diagnosisFields: EligibilityField[]
}

const isExtraField = (field: EligibilityField): field is ExtraField => (EXTRA_RULE_FIELDS as readonly string[]).includes(field)

/** 이미 답한 추가 질문인지 */
function isAnswered(field: ExtraField, info: SupportExtraInfo): boolean {
  if (field === 'region') return Boolean(info.region?.sido)
  return info[field] !== undefined
}

/**
 * 보여 줄 질문.
 * - 'check' 판정에서 값이 없어 판정하지 못한 필드
 * - 이미 답한 추가 질문 (답을 고칠 수 있게 계속 보여 준다)
 */
export function planExtraQuestions(checkMatches: readonly ProgramMatch[], extraInfo: SupportExtraInfo): ExtraQuestionPlan {
  const missing = new Set(checkMatches.flatMap((m) => m.missingFields))
  return {
    extraFields: EXTRA_RULE_FIELDS.filter((field) => missing.has(field) || isAnswered(field, extraInfo)),
    diagnosisFields: [...missing].filter((field) => !isExtraField(field)),
  }
}
