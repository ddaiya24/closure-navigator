/**
 * 기능별 페이지 주소 모음 (공용).
 * 라우터를 붙일 때 페이지 간 링크는 문자열을 직접 쓰지 말고 이 상수를 사용한다.
 * 주소를 추가·변경하면 SHARED_CHANGES.md에 기록한다.
 */
export const ROUTES = {
  home: '/',
  // 로그인·회원가입 (2026-12-05). 홈의 '내 폐업 계획 시작하기'가 여기로 온다
  login: '/login',
  // 기능 전체 현황을 한 화면에 모은 대시보드 (2026-11-30)
  dashboard: '/dashboard',
  roadmap: '/roadmap',
  // 상황 진단 화면은 로드맵 안에 있다: 진단 정보가 있으면 ?edit=diagnosis로 수정 양식을 바로 연다 (2026-11-30)
  diagnosisEdit: '/roadmap?edit=diagnosis',
  supportMatching: '/support',
  simulator: '/finance',
  // 재무·세금 시뮬레이터의 탭 (FinancePage가 ?tab=으로 그 탭을 연다, 2026-11-30)
  financeInput: '/finance?tab=input',
  financeScenario: '/finance?tab=scenario',
  // 세금 신고 가이드는 재무·세금 시뮬레이터 안의 탭이다 (2026-11-25: 페이지가 없어 ?tab=tax로 그 탭을 연다)
  taxGuide: '/finance?tab=tax',
  disposal: '/disposal',
  calendar: '/calendar',
  community: '/community',
} as const

export type RouteKey = keyof typeof ROUTES
