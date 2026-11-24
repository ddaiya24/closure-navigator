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
  taxGuide: '/tax-guide',
  disposal: '/disposal',
  calendar: '/calendar',
  community: '/community',
} as const

export type RouteKey = keyof typeof ROUTES
