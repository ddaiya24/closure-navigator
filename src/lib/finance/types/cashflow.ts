/**
 * 날짜별 현금흐름 데이터 구조.
 *
 * 금액·정산 방식(보증금 공제 / 현금 지급 / 미확정)은 기존 재무 계산(calculateFinance)이 단일 원천이고,
 * 여기서는 '언제' 현금이 이동하는지만 관리한다. 날짜는 모두 Asia/Seoul 기준 YYYY-MM-DD 문자열.
 */
export interface CashFlowSchedule {
  /** 분석 기준일. null이면 오늘(Asia/Seoul) */
  asOfDate: string | null
  /** 출처 항목 ID → 현금 이동 예정일 (대출은 대출 카드의 날짜를 사용) */
  dates: Partial<Record<string, string>>
  /** 이벤트 ID → 기준일 이전에 이미 이동해 '현재 보유 현금·예금'에 반영되었는지 */
  completed: Partial<Record<string, boolean>>
}

export type CashFlowDirection = 'in' | 'out'

export type CashFlowEventStatus =
  /** 금액·날짜가 있고 기준일 이후 → 그래프에 반영 */
  | 'scheduled'
  /** 날짜 미입력 → 그래프 제외 (임의 날짜 배치 안 함) */
  | 'undated'
  /** 금액 미확정 → 그래프 제외 */
  | 'amountUnknown'
  /** 기준일 이전 날짜인데 현재 현금 반영 여부를 확인하지 않음 → 그래프 제외, 확인 요청 */
  | 'beforeAsOf'
  /** 기준일 이전에 이미 이동해 시작 잔액에 포함됨 → 그래프 제외 (이중 계산 방지) */
  | 'completed'

/** 날짜를 어디에 저장하는지 (입력 화면에서 같은 원천을 수정하기 위함) */
export type CashFlowDateRef =
  | { type: 'schedule'; key: string }
  | { type: 'loanRepay'; loanId: string }
  | { type: 'loanCost'; loanId: string }

export type CashFlowEventKind = 'deposit' | 'loan' | 'asset' | 'subsidy' | 'expense'

export interface CashFlowEvent {
  /** 고유 ID */
  id: string
  /** 출처 항목 ID (재무 항목 key 또는 loan:<id>) */
  sourceId: string
  label: string
  kind: CashFlowEventKind
  direction: CashFlowDirection
  /** 원 단위 금액. 미확정이면 null */
  amount: number | null
  /** YYYY-MM-DD. 미입력이면 null */
  date: string | null
  /** 금액과 날짜가 모두 정해졌는지 */
  confirmed: boolean
  status: CashFlowEventStatus
  dateRef: CashFlowDateRef
  /** 참고 설명 (예: 보증금 공제분 제외) */
  note?: string
}

export interface CashFlowDay {
  date: string
  events: CashFlowEvent[]
  inflow: number
  outflow: number
  net: number
  openingBalance: number
  closingBalance: number
  /**
   * 같은 날 유입·유출의 실제 순서를 알 수 없어 일중 부족 가능성만 있는 경우
   * (유출을 먼저 처리하면 음수, 일말 잔액은 0 이상). 확정된 부족으로 보지 않는다.
   */
  intradayShortagePossible: boolean
}

export interface CashFlowPoint {
  date: string
  balance: number
  /** 기준일 시작 잔액 지점 */
  isStart: boolean
}

export interface ShortageRange {
  start: string
  /** 잔액이 다시 0 이상이 되는 날 (없으면 null = 분석 기간 끝까지 부족) */
  end: string | null
}

export interface CashFlowSimulation {
  asOfDate: string
  startBalance: number
  /** 현재 보유 현금·예금이 입력되지 않았거나 미확정 */
  startBalanceKnown: boolean
  days: CashFlowDay[]
  points: CashFlowPoint[]
  endDate: string
  endBalance: number
  minBalance: number
  minDate: string
  /** 일말 잔액이 처음 음수가 되는 날 */
  firstShortageDate: string | null
  /** 최대 예상 자금 부족액 (양수, 부족이 없으면 0) */
  maxShortage: number
  shortageRanges: ShortageRange[]
  /** 그래프에서 제외된 이벤트 */
  excluded: CashFlowEvent[]
  /** 미확정 요소가 있어 확정적인 미래 잔액으로 볼 수 없음 */
  isEstimateOnly: boolean
}
