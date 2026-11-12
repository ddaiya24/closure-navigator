import type { Industry } from './types'

/**
 * 업종별 허가·신고 업종 기본값.
 * 허가·신고 업종은 세무서 폐업신고와 별도로 시·군·구청에 영업 폐업신고가 필요하다.
 * - 식당·카페: 식품위생법상 영업신고
 * - 미용실: 공중위생관리법상 영업신고
 * - 온라인판매: 전자상거래법상 통신판매업 신고
 * - 소매점·서비스·기타: 업종마다 다르므로 기본값은 해당 없음 (담배·주류 판매 등은 사용자가 직접 true로 바꾼다)
 */
const LICENSED_BY_INDUSTRY: Record<Industry, boolean> = {
  restaurant: true,
  beauty: true,
  online: true,
  retail: false,
  service: false,
  other: false,
}

/** 업종으로 허가·신고 업종 여부의 기본값을 계산한다. */
export function inferLicensedIndustry(industry: Industry): boolean {
  return LICENSED_BY_INDUSTRY[industry]
}
