/**
 * 기능별 페이지 주소 모음 (공용).
 * 라우터를 붙일 때 페이지 간 링크는 문자열을 직접 쓰지 말고 이 상수를 사용한다.
 * 주소를 추가·변경하면 SHARED_CHANGES.md에 기록한다.
 */
export const ROUTES = {
  home: '/',
  roadmap: '/roadmap',
  supportMatching: '/support',
  simulator: '/finance',
  // 세금 신고 가이드는 재무·세금 시뮬레이터 안의 탭이다 (2026-11-25: 페이지가 없어 ?tab=tax로 그 탭을 연다)
  taxGuide: '/finance?tab=tax',
  disposal: '/disposal',
  calendar: '/calendar',
  community: '/community',
} as const

export type RouteKey = keyof typeof ROUTES
