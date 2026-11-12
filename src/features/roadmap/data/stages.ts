import type { Stage } from './types'

/** 로드맵 9단계 (order 순) */
export const STAGES: readonly Stage[] = [
  { id: 'decide', order: 1, title: '결정과 준비' },
  { id: 'lease', order: 2, title: '임대차 정리' },
  { id: 'staff', order: 3, title: '직원 정리' },
  { id: 'contracts', order: 4, title: '각종 계약 해지' },
  { id: 'disposal', order: 5, title: '재고와 집기 처분' },
  { id: 'demolition', order: 6, title: '철거와 원상복구' },
  { id: 'report', order: 7, title: '폐업 신고' },
  { id: 'tax', order: 8, title: '세금 마무리' },
  { id: 'after', order: 9, title: '폐업 이후' },
]
