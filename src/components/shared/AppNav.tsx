'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { isActiveNav, NAV_ITEMS } from '@/lib/shared/navigation'
import { ROUTES } from '@/lib/shared/routes'

/**
 * 모든 페이지 위에 붙는 공통 메뉴 (src/app/layout.tsx에서 그린다).
 * - 화면 위에 고정하지 않는다: 재무 화면이 자기 탭 줄을 위에 고정(sticky)하고 있어서 겹치지 않게
 * - 좁은 화면에서는 메뉴 줄을 가로로 밀어서 본다
 * - 색은 globals.css가 불러오는 공용 색 토큰(bg-card, border-line 등)을 쓴다. 전체 디자인 때 다듬는다
 */
export function AppNav() {
  const pathname = usePathname() ?? ''

  return (
    <header className="border-b border-line bg-card">
      <nav
        aria-label="주요 메뉴"
        className="mx-auto flex max-w-6xl items-center gap-6 overflow-x-auto px-4 sm:px-6"
      >
        {/* 좁은 화면에서는 메뉴 네 개가 한 줄에 들어가도록 앱 이름을 숨긴다 */}
        <Link href={ROUTES.home} className="hidden shrink-0 py-3 text-sm font-semibold text-ink sm:block">
          폐업 내비게이터
        </Link>
        <ul className="flex gap-1">
          {NAV_ITEMS.map((item) => {
            const active = isActiveNav(pathname, item.href)
            return (
              <li key={item.href} className="shrink-0">
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex min-h-11 items-center border-b-2 px-3 text-sm whitespace-nowrap transition-colors ${
                    active
                      ? 'border-brand-600 font-semibold text-brand-600'
                      : 'border-transparent text-ink-soft hover:text-ink'
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </header>
  )
}
