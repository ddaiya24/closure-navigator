import { toDisposalItems, type DisposalSession } from '@/lib/disposal'

/** 물품 정리 화면의 다섯 단계 (DisposalPage의 단계 표시와 같은 이름·순서) */
export const DISPOSAL_STEPS = ['사진 올리기', '사진 분석', '목록 확정', '중고 가격', '판매글'] as const

export interface DisposalOverview {
  /** 작업을 시작했는지 (사진이나 품목이 하나라도 있음) */
  started: boolean
  /** 지금 단계 1~5 */
  step: number
  /** 정리한 물품 수 (품목별 수량 합) */
  itemCount: number
  /** 가격을 확정한 물품의 예상 판매 금액 합 (원, 단가 × 수량). 확정한 가격이 없으면 null */
  expectedTotal: number | null
}

/**
 * 저장된 물품 정리 작업에서 대시보드 카드 값을 만든다.
 * 단계 판단은 물품 정리 화면과 같다: 사진 → 분석 → 목록 확정 → 가격 → 판매글.
 * (분석이 진행 중이던 상태는 저장되지 않으므로, 사진만 있고 품목이 없으면 '사진 분석' 단계로 본다)
 */
export function summarizeDisposal(session: DisposalSession | null): DisposalOverview {
  if (!session || (session.photos.length === 0 && session.items.length === 0)) {
    return { started: false, step: 1, itemCount: 0, expectedTotal: null }
  }
  const step =
    session.items.length === 0
      ? 2
      : !session.itemsConfirmed || session.step === 'list'
        ? 3
        : !session.confirmedPrices
          ? 4
          : 5
  const itemCount = session.items.reduce((sum, item) => sum + item.quantity, 0)
  const priced = toDisposalItems(session)
  const expectedTotal = priced.length > 0 ? priced.reduce((sum, item) => sum + item.estimatedPrice, 0) : null
  return { started: true, step, itemCount, expectedTotal }
}
