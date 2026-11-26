/**
 * 공통 메뉴 항목 (공용, React 없음).
 * 주소는 ROUTES에서 가져오므로 주소가 바뀌어도 메뉴는 따로 고치지 않는다.
 * 메뉴를 추가·변경하면 SHARED_CHANGES.md에 기록한다.
 */
import { ROUTES } from './routes'

export interface NavItem {
  href: string
  label: string
}

/**
 * 지금 앱에 페이지가 있는 기능만 넣는다.
 * - 세금 신고 가이드(ROUTES.taxGuide)는 페이지가 아직 없다
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: ROUTES.roadmap, label: '폐업 로드맵' },
  { href: ROUTES.supportMatching, label: '지원제도' },
  { href: ROUTES.simulator, label: '재무·세금' },
  { href: ROUTES.disposal, label: '물품 정리' },
  { href: ROUTES.calendar, label: '캘린더' },
  { href: ROUTES.community, label: '커뮤니티' },
]

/** 지금 주소가 메뉴 항목의 페이지(또는 그 아래 주소)인지. '/finance/x'도 '/finance' 메뉴로 본다 */
export function isActiveNav(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}
