/**
 * 팀원 모듈 연동용 인터페이스.
 * 다른 모듈은 이 타입에 맞춰 데이터를 넘겨주면 재무 계산에 반영된다.
 */

/* ───────── [무현] 사진 기반 집기·재고 처분 ───────── */

export type DisposalStatus = 'pending' | 'listed' | 'reserved' | 'sold' | 'discarded'

export interface DisposalItem {
  itemId: string
  itemName: string
  /** 처분 예상액 (원) */
  estimatedPrice: number
  /** 실제 판매액 (원). 판매 완료 전에는 null */
  actualSalePrice: number | null
  status: DisposalStatus
}

/* ───────── [희선] 캘린더 ───────── */

export interface CalendarEvent {
  id: string
  title: string
  /** YYYY-MM-DD. 날짜를 단정할 수 없는 일정은 null */
  date: string | null
  description: string
  completed: boolean
  sourceUrl: string
  /** 'statutory' = 기본 법정기한, 'adjusted' = 휴일 보정 예상, 'undetermined' = 날짜 미정 */
  dateKind: 'statutory' | 'adjusted' | 'undetermined'
  /** 캘린더 쪽에서 출처 모듈 구분용 */
  origin: 'finance-tax'
}

/* ───────── [기범] 지원제도 매칭 ───────── */

export type SubsidyStatus =
  | 'eligible' // 신청 가능
  | 'applied' // 신청 완료·심사 중
  | 'approved' // 지급 확정
  | 'received' // 실제 수령
  | 'rejected'

export interface SubsidyRecord {
  programId: string
  programName: string
  /** 예상 지원 금액 (원) */
  expectedAmount: number
  status: SubsidyStatus
  /** 실제 수령액 (원). 수령 전에는 null */
  receivedAmount: number | null
}

export interface IntegrationData {
  disposalItems: DisposalItem[]
  subsidies: SubsidyRecord[]
}
