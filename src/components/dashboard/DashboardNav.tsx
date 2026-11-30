'use client'

import {
  CalendarDays,
  Feather,
  HandHeart,
  LayoutGrid,
  MessagesSquare,
  Package,
  Route,
  Settings,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { isActiveNav } from '@/lib/shared/navigation'
import { ROUTES } from '@/lib/shared/routes'

interface RailItem {
  href: string
  label: string
  icon: LucideIcon
}

/** 왼쪽 아이콘 메뉴 (주소는 모두 ROUTES에서) */
const RAIL_ITEMS: readonly RailItem[] = [
  { href: ROUTES.dashboard, label: '대시보드', icon: LayoutGrid },
  { href: ROUTES.roadmap, label: '폐업 로드맵', icon: Route },
  { href: ROUTES.supportMatching, label: '지원제도', icon: HandHeart },
  { href: ROUTES.simulator, label: '재무·세금', icon: Wallet },
  { href: ROUTES.disposal, label: '물품 정리', icon: Package },
  { href: ROUTES.calendar, label: '캘린더', icon: CalendarDays },
  { href: ROUTES.community, label: '커뮤니티', icon: MessagesSquare },
]

/**
 * 대시보드 왼쪽 세로 메뉴 (넓은 화면에서만, 좁은 화면은 공통 메뉴 AppNav를 쓴다).
 * - 지금 화면 메뉴는 짙은 초록 원 + aria-current="page"
 * - 아이콘 아래 메뉴 이름이 늘 보이고, 마우스를 올리면 같은 이름이 말풍선(title)으로도 뜬다
 * - 설정은 페이지가 없어 누르면 onUnavailable(안내)만 부른다
 */
export function DashboardNav({ onUnavailable }: { onUnavailable: (feature: string) => void }) {
  const pathname = usePathname() ?? ''

  return (
    <aside
      aria-label="대시보드 메뉴"
      className="hidden w-[92px] shrink-0 flex-col items-center justify-between rounded-[var(--radius-panel)] bg-card px-2 py-6 shadow-[0_2px_12px_rgba(22,85,64,0.05)] lg:sticky lg:top-6 lg:flex lg:max-h-[calc(100vh-48px)] lg:self-start"
    >
      <Link
        href={ROUTES.home}
        aria-label="홈으로 이동"
        title="홈으로 이동"
        className="app-focus flex size-11 items-center justify-center rounded-full bg-brand-50 text-brand-700"
      >
        <Feather size={22} strokeWidth={1.75} aria-hidden="true" />
      </Link>

      <nav aria-label="서비스 메뉴" className="my-6 w-full">
        <ul className="flex flex-col items-center gap-4">
          {RAIL_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActiveNav(pathname, href)
            return (
              <li key={href} className="w-full">
                <Link
                  href={href}
                  aria-label={label}
                  aria-current={active ? 'page' : undefined}
                  title={label}
                  className={`app-focus group flex w-full flex-col items-center gap-1 rounded-[var(--radius-box)] py-0.5 ${
                    active ? 'text-brand-700' : 'text-ink-soft hover:text-brand-700'
                  }`}
                >
                  <span
                    className={`flex size-11 items-center justify-center rounded-full transition-colors ${
                      active ? 'bg-brand-700 text-white' : 'group-hover:bg-brand-50'
                    }`}
                  >
                    <Icon size={21} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span className={`text-[11px] leading-tight ${active ? 'font-semibold' : 'font-medium'}`}>{label}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      <button
        type="button"
        aria-label="설정"
        title="설정"
        onClick={() => onUnavailable('설정')}
        className="app-focus group flex flex-col items-center gap-1 rounded-[var(--radius-box)] text-ink-soft hover:text-brand-700"
      >
        <span className="flex size-10 items-center justify-center rounded-full transition-colors group-hover:bg-brand-50">
          <Settings size={20} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <span className="text-[11px] leading-tight font-medium">설정</span>
      </button>
    </aside>
  )
}
