import {
  CalendarDays,
  HandHeart,
  LayoutGrid,
  MessagesSquare,
  Package,
  Route,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { ROUTES } from '@/lib/shared/routes'

/**
 * 공용 사이드바·하단 탭 바의 메뉴 (2026-11-30). 주소는 ROUTES에서만 가져온다.
 * - label: 메뉴 이름 (화면 읽기 프로그램·말풍선에도 이 이름)
 * - shortLabel: 하단 탭 바처럼 좁은 곳에 보이는 짧은 이름 (없으면 label)
 * - mobile: 'tab' = 하단 탭 바에 바로 보임, 'more' = '더보기' 안
 */
export interface AppMenuItem {
  href: string
  label: string
  shortLabel?: string
  icon: LucideIcon
  mobile: 'tab' | 'more'
}

export const APP_MENU: readonly AppMenuItem[] = [
  { href: ROUTES.dashboard, label: '대시보드', icon: LayoutGrid, mobile: 'tab' },
  { href: ROUTES.roadmap, label: '폐업 로드맵', shortLabel: '로드맵', icon: Route, mobile: 'tab' },
  { href: ROUTES.supportMatching, label: '지원제도', icon: HandHeart, mobile: 'tab' },
  { href: ROUTES.simulator, label: '재무·세금', icon: Wallet, mobile: 'more' },
  { href: ROUTES.disposal, label: '물품 정리', icon: Package, mobile: 'more' },
  { href: ROUTES.calendar, label: '캘린더', icon: CalendarDays, mobile: 'tab' },
  { href: ROUTES.community, label: '커뮤니티', icon: MessagesSquare, mobile: 'more' },
]

/** 페이지가 아직 없는 메뉴 (누르면 '준비 중' 안내) */
export const UNAVAILABLE_MESSAGE = '준비 중인 기능이에요'
