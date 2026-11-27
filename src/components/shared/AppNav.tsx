'use client'

import { Feather } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { isActiveNav, NAV_ITEMS } from '@/lib/shared/navigation'
import { ROUTES } from '@/lib/shared/routes'

/**
 * 모든 페이지 위에 붙는 공통 메뉴 (src/app/layout.tsx에서 그린다). Stitch 디자인 (2026-11-25).
 * - 흰 바탕, 왼쪽 브랜드(깃털 아이콘 + Feather Close, 홈으로), 가운데 메뉴. 지금 화면 메뉴는 초록 글씨 + 밑줄
 * - 화면 위에 고정하지 않는다: 재무 화면이 자기 탭 줄을 위에 고정(sticky)하고 있어서 겹치지 않게
 * - 좁은 화면에서는 앱 이름 아래 줄에 메뉴를 두고 가로로 밀어서 본다
 */
export function AppNav() {
  const pathname = usePathname() ?? ''

  return (
    <header className="border-b border-line bg-card">
      <nav
        aria-label="주요 메뉴"
        className="mx-auto flex max-w-[1120px] flex-col px-6 md:h-16 md:flex-row md:items-center md:gap-8"
      >
        <Link
          href={ROUTES.home}
          aria-current={pathname === ROUTES.home ? 'page' : undefined}
          className="app-focus text-card-title inline-flex shrink-0 items-center gap-2 self-start rounded py-3 whitespace-nowrap text-ink md:self-auto md:py-0"
        >
          {/* 브랜드 로고: 작은 깃털 아이콘 + 이름 (2026-11-27 리브랜딩). 아이콘은 장식이라 링크 이름은 'Feather Close' */}
          <Feather size={18} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
          Feather Close
        </Link>
        <ul className="-mx-6 flex gap-6 overflow-x-auto px-6 [scrollbar-width:none] md:mx-auto md:h-full md:gap-8 md:px-0">
          {NAV_ITEMS.map((item) => {
            const active = isActiveNav(pathname, item.href)
            return (
              <li key={item.href} className="shrink-0">
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`app-focus inline-flex h-12 items-center border-b-2 text-sm font-medium whitespace-nowrap transition-colors md:h-16 ${
                    active ? 'border-brand-600 text-brand-600' : 'border-transparent text-ink-soft hover:text-brand-600'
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
