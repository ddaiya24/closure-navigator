'use client'

import { Feather, LogOut, Settings } from 'lucide-react'
import Link from 'next/link'
import { isActiveNav } from '@/lib/shared/navigation'
import { ROUTES } from '@/lib/shared/routes'
import { APP_MENU } from './appMenu'
import { useSlidingIndicator } from './motion'

/**
 * 모든 페이지(홈 '/' 제외) 왼쪽에 고정되는 아이콘 메뉴 (2026-11-30, 대시보드 왼쪽 메뉴를 공용으로 옮김).
 * - 넓은 화면(768px 이상)에서만 보이고, 좁은 화면은 MobileTabBar가 대신한다
 * - 맨 위 로고(깃털 + Feather Close)는 홈(랜딩, '/')으로 간다 (2026-12-03, 대시보드 로그아웃 버튼 대신)
 * - 지금 화면 메뉴(하위 주소 포함)는 짙은 초록 원 + aria-current="page"
 *   초록 원은 하나만 그려 다른 메뉴로 갈 때 0.3초 동안 미끄러진다 (2026-12-03, 스크립트 전에는 메뉴마다 원래 원)
 * - 메뉴 이름이 아이콘 아래 늘 보이고, 마우스를 올리면 같은 이름이 말풍선(title)으로도 뜬다
 */
export function Sidebar({
  pathname,
  onUnavailable,
  userLabel = null,
  onLogout,
}: {
  pathname: string
  onUnavailable: () => void
  /** 로그인한 아이디 (로그인하지 않았으면 null → 로그아웃 버튼 없음, 2026-12-05) */
  userLabel?: string | null
  onLogout?: () => void
}) {
  const activeHref = APP_MENU.find(({ href }) => isActiveNav(pathname, href))?.href ?? ''
  const navRef = useSlidingIndicator<HTMLElement>([activeHref])
  return (
    <aside
      aria-label="사이드바"
      className="fixed inset-y-0 left-0 z-30 hidden w-[92px] flex-col items-center border-r border-line bg-card px-2 py-5 md:flex"
    >
      <Link
        href={ROUTES.home}
        aria-label="Feather Close 홈으로 이동"
        title="홈으로 이동"
        className="app-focus flex flex-col items-center gap-1.5 rounded-[var(--radius-box)] px-1 py-1 text-brand-700"
      >
        <span className="flex size-11 items-center justify-center rounded-full bg-brand-50">
          <Feather size={22} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <span className="text-center font-display text-[11px] leading-tight font-bold">Feather Close</span>
      </Link>

      {/* 메뉴가 화면 높이보다 길면(낮은 노트북 화면) 메뉴 부분만 스크롤 */}
      <nav
        ref={navRef}
        aria-label="주요 메뉴"
        className="relative my-5 w-full min-h-0 flex-1 overflow-y-auto [scrollbar-width:none] [--motion-indicator:300ms]"
      >
        <span aria-hidden="true" className="motion-indicator rounded-full bg-brand-700" />
        <ul className="flex flex-col items-center gap-3">
          {APP_MENU.map(({ href, label, icon: Icon }) => {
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
                    data-indicator-active={active ? 'true' : undefined}
                    className={`relative flex size-11 items-center justify-center rounded-full transition-colors ${
                      active ? 'bg-brand-700 text-white [[data-indicator=ready]_&]:bg-transparent' : 'group-hover:bg-brand-50'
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

      {userLabel && onLogout && (
        <button
          type="button"
          aria-label={`로그아웃 (${userLabel})`}
          title={`${userLabel} · 로그아웃`}
          onClick={onLogout}
          className="app-focus group mb-3 flex flex-col items-center gap-1 rounded-[var(--radius-box)] text-ink-soft hover:text-brand-700"
        >
          <span className="flex size-10 items-center justify-center rounded-full transition-colors group-hover:bg-brand-50">
            <LogOut size={20} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <span className="text-[11px] leading-tight font-medium">로그아웃</span>
        </button>
      )}
      <button
        type="button"
        aria-label="설정"
        title="설정"
        onClick={onUnavailable}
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
