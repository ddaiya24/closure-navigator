/**
 * 지원제도 예상 금액 → 재무·세금 시뮬레이터의 지원금 목록 (순수 함수, 브라우저 API 없음).
 * 재무 모듈은 SubsidyRecord 형식(@/lib/finance 공개 타입)으로 지원금을 받는다.
 */
import type { SubsidyRecord } from '@/lib/finance'
import type { SupportEstimate } from './estimate'

/**
 * '확정된 지원제도'(받을 수 있음 + 사용자가 확정한 제도)의 예상 금액을 재무 지원금 목록으로 바꾼다.
 * - 상태는 'approved'(지급 확정): 재무 계산의 예상 회수 자금(남는 돈)에 더해진다 (2026-12-05 사용자 결정)
 * - 금액을 알 수 없는 제도·검토 전 자동 정리 공고는 estimate.items에 없으므로 넘기지 않는다
 * @param estimate estimateMatches(확정된 지원제도) 결과
 */
export function toSubsidyRecords(estimate: SupportEstimate): SubsidyRecord[] {
  return estimate.items.map((item) => ({
    programId: item.programId,
    programName: item.programName,
    expectedAmount: item.amount,
    status: 'approved',
    receivedAmount: null,
  }))
}
