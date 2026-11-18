export type TaxFilingId =
  | 'businessClosureReport'
  | 'vatClosureReturn'
  | 'globalIncomeTax'
  | 'corporateTax'
  | 'withholdingTax'
  | 'remainingGoodsVat'
  | 'exemptBusinessReport'

/**
 * 날짜 확정도
 * - statutory   : 기본 법정기한 (휴일 보정 전)
 * - adjusted    : 주말·고정 공휴일 보정을 반영한 예상 기한 (음력·대체공휴일 등 미반영 가능)
 * - undetermined: 정보 부족으로 날짜를 단정하지 않음
 */
export type DeadlineKind = 'statutory' | 'adjusted' | 'undetermined'

export interface TaxDeadline {
  /** 기본 법정기한 YYYY-MM-DD (없으면 null) */
  statutoryDate: string | null
  /** 휴일 보정 후 예상 기한 (보정이 없으면 statutoryDate와 같음) */
  adjustedDate: string | null
  /** 신고 기간 시작일 (기간형 신고일 때) */
  periodStart: string | null
  kind: DeadlineKind
  /** 화면 표시용 설명 */
  note: string
}

export interface OfficialLink {
  label: string
  url: string
}

export interface TaxRule {
  id: TaxFilingId
  name: string
  target: string
  documents: string[]
  cautions: string[]
  links: OfficialLink[]
  /** 법령·국세청 자료로 세부 내용 확인이 필요한 경우 */
  needsOfficialCheck: boolean
}

export interface TaxFiling extends TaxRule {
  deadline: TaxDeadline
  /** 사업자 유형 등으로 인해 별도 세무 검토가 필요한 경우 */
  reviewRequired: boolean
  reviewReason?: string
}

export type TaxChecklistState = Partial<Record<TaxFilingId, boolean>>
