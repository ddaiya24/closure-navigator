import { toDisposalItems } from '../logic/toDisposalItems'
import { loadSession } from '../store/disposalStore'
import type { DisposalItem } from '../types'

/**
 * 재무·세금 시뮬레이터 연동: 가격을 확정한 처분 물품 목록(재무 모듈 DisposalItem 형식, estimatedPrice = 단가 × 수량).
 * localStorage를 읽으므로 브라우저에서만 호출한다. 서버에서는 빈 배열.
 */
export function getDisposalItems(): DisposalItem[] {
  return toDisposalItems(loadSession())
}
