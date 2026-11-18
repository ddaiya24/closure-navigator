import type { DisposalItem, SubsidyRecord } from '../types/integrations'

export interface DisposalTotals {
  /** 판매 완료 물품의 실제 판매액 합계 */
  soldActual: number
  /** 아직 판매되지 않은 물품의 예상액 합계 */
  pendingEstimated: number
  /** 재무 계산에 반영할 금액 = soldActual + pendingEstimated (중복 없음) */
  total: number
  soldCount: number
  pendingCount: number
}

/**
 * 사진 모듈의 물품 목록 → 집기 처분 수익.
 * 각 물품은 판매 완료면 실제 판매액, 미판매면 예상액 중 하나만 반영한다.
 * 폐기 물품은 0원.
 */
export function summarizeDisposal(items: DisposalItem[]): DisposalTotals {
  let soldActual = 0
  let pendingEstimated = 0
  let soldCount = 0
  let pendingCount = 0
  for (const item of items) {
    if (item.status === 'discarded') continue
    if (item.status === 'sold') {
      soldActual += item.actualSalePrice ?? item.estimatedPrice
      soldCount++
    } else {
      pendingEstimated += item.estimatedPrice
      pendingCount++
    }
  }
  return { soldActual, pendingEstimated, total: soldActual + pendingEstimated, soldCount, pendingCount }
}

export interface SubsidyTotals {
  /** 지급 확정(미수령) 금액 — 예상 회수 자금으로 반영 */
  approved: number
  /** 실제 수령 금액 */
  received: number
  /** 신청 가능·심사 중 금액 — 계산에 반영하지 않음 (참고용) */
  potential: number
}

/**
 * 지원금은 '지급 확정' 또는 '수령 완료' 상태일 때만 현금으로 계산한다.
 * 신청 가능 금액은 자동 합산하지 않는다.
 */
export function summarizeSubsidies(subsidies: SubsidyRecord[]): SubsidyTotals {
  const totals: SubsidyTotals = { approved: 0, received: 0, potential: 0 }
  for (const s of subsidies) {
    if (s.status === 'received') totals.received += s.receivedAmount ?? s.expectedAmount
    else if (s.status === 'approved') totals.approved += s.expectedAmount
    else if (s.status === 'eligible' || s.status === 'applied') totals.potential += s.expectedAmount
  }
  return totals
}
