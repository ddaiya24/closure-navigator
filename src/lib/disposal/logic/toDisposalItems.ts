import type { DisposalItem, DisposalSession } from '../types'

// 재무·세금 시뮬레이터 연동 데이터 변환 (순수 함수).
// 목록과 가격을 모두 확정한 품목만, 예상 금액은 확정 단가 × 수량.
export function toDisposalItems(session: DisposalSession | null): DisposalItem[] {
  if (!session || !session.itemsConfirmed || !session.confirmedPrices) return []
  const prices = session.confirmedPrices
  return session.items
    .filter((item) => typeof prices[item.id] === 'number' && prices[item.id] > 0)
    .map((item) => {
      const sale = session.sales[item.id]
      return {
        itemId: item.id,
        itemName: item.name,
        estimatedPrice: prices[item.id] * item.quantity,
        actualSalePrice: sale?.status === 'sold' ? sale.actualSalePrice : null,
        status: sale?.status ?? 'pending',
      }
    })
}
