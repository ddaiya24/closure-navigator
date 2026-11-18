import type { DeadlineRule } from './types'

/**
 * 이름 붙은 마감일 규칙 (공용).
 * 로드맵과 세금 신고 가이드가 같은 기한을 보여주도록 꼭 지켜야 하는 기한은 여기서 꺼내 쓴다.
 * 예: calculateDeadline(DEADLINE_RULES.vatFinal, diagnosis, getHolidays())
 *
 * 근거 법령·기한은 바뀔 수 있으므로 화면에서는 "최종 확인은 공식 기관에서" 안내를 함께 보여준다.
 */
export const DEADLINE_RULES = {
  /** 사업자 폐업신고: 폐업일 당일 */
  businessClosure: { base: 'closureDate', kind: 'offsetDays', value: 0, shift: 'forward' },

  /** 부가가치세 폐업 확정신고: 폐업일이 속한 달의 다음 달 25일 */
  vatFinal: { base: 'closureDate', kind: 'nextMonthDay', value: 25, shift: 'forward' },

  /** 종합소득세 신고: 폐업한 다음 해 5월 31일 (성실신고확인 대상자는 6월 30일) */
  incomeTax: { base: 'closureDate', kind: 'nextYearMay', value: 31, shift: 'forward' },

  /** 원천세 신고·납부: 퇴직일이 속한 달의 다음 달 10일 */
  withholdingTax: { base: 'retireDate', kind: 'nextMonthDay', value: 10, shift: 'forward' },

  /** 해고 예고: 퇴직일 30일 전까지 (휴일이면 앞당긴다) */
  dismissalNotice: { base: 'retireDate', kind: 'offsetDays', value: -30, shift: 'backward' },

  /** 퇴직금·잔여 임금 지급: 퇴직일부터 14일 이내 (지급 의무라 휴일이면 앞당긴다) */
  finalPay: { base: 'retireDate', kind: 'offsetDays', value: 14, shift: 'backward' },

  /** 4대보험 자격상실 신고: 가장 짧은 건강보험 기준 14일 */
  insuranceLoss: { base: 'retireDate', kind: 'offsetDays', value: 14, shift: 'forward' },

  /** 4대보험 사업장 탈퇴 신고: 폐업일부터 14일 */
  insuranceWorkplaceWithdraw: { base: 'closureDate', kind: 'offsetDays', value: 14, shift: 'forward' },

  /** 임대차 해지 통보: 계약 만료일 - 계약서상 해지 통보 기간 (진단 정보에서 읽음) */
  leaseNotice: {
    base: 'leaseEndDate',
    kind: 'offsetMonths',
    value: { fromDiagnosis: 'leaseNoticeMonths', sign: -1 },
    shift: 'backward',
  },
} as const satisfies Record<string, DeadlineRule>

export type DeadlineRuleName = keyof typeof DEADLINE_RULES
