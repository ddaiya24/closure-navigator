'use client'

import { Ellipsis, LogOut, Settings } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { isActiveNav } from '@/lib/shared/navigation'
import { APP_MENU } from './appMenu'

const TAB_ITEMS = APP_MENU.filter((item) => item.mobile === 'tab')
const MORE_ITEMS = APP_MENU.filter((item) => item.mobile === 'more')

/**
 * 좁은 화면(768px 미만)의 하단 고정 탭 바 (2026-11-30). 넓은 화면은 Sidebar가 대신한다.
 * - 대시보드·로드맵·지원제도·캘린더 + '더보기'(재무·세금, 물품 정리, 커뮤니티, 설정)
 * - 지금 화면이 '더보기' 안의 메뉴면 '더보기'를 선택 상태로 보여 준다
 * - 층: 캘린더의 저장 안내(z-index 10)보다 아래(z 9)라 그 안내를 가리지 않는다. 대화상자(<dialog>)는 늘 맨 위
 */
export function MobileTabBar({
  pathname,
  onUnavailable,
  userLabel = null,
  onLogout,
}: {
  pathname: string
  onUnavailable: () => void
  /** 로그인한 아이디 (있으면 '더보기'에 로그아웃, 2026-12-05) */
  userLabel?: string | null
  onLogout?: () => void
}) {
  const [open, setOpen] = useState(false)
  const sheetId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const moreActive = MORE_ITEMS.some((item) => isActiveNav(pathname, item.href))

  // 더보기 창: 바깥을 누르거나 Esc를 누르면 닫는다
  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={rootRef} className="fixed inset-x-0 bottom-0 z-[9] md:hidden">
      {open && (
        <div
          id={sheetId}
          className="mx-3 mb-2 rounded-[var(--radius-panel)] border border-line bg-card p-2 shadow-[0_8px_28px_rgba(13,51,38,0.16)]"
        >
          <ul className="grid grid-cols-2 gap-1">
            {MORE_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = isActiveNav(pathname, href)
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setOpen(false)}
                    className={`app-focus flex items-center gap-3 rounded-[var(--radius-box)] px-3 py-3 text-sm font-medium ${
                      active ? 'bg-brand-50 text-brand-700' : 'text-ink hover:bg-surface'
                    }`}
                  >
                    <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              )
            })}
            <li>
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  onUnavailable()
                }}
                className="app-focus flex w-full items-center gap-3 rounded-[var(--radius-box)] px-3 py-3 text-sm font-medium text-ink hover:bg-surface"
              >
                <Settings size={20} strokeWidth={1.75} aria-hidden="true" />
                설정
              </button>
            </li>
            {userLabel && onLogout && (
              <li className="col-span-2 border-t border-line pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false)
                    onLogout()
                  }}
                  className="app-focus flex w-full items-center gap-3 rounded-[var(--radius-box)] px-3 py-3 text-sm font-medium text-ink hover:bg-surface"
                >
                  <LogOut size={20} strokeWidth={1.75} aria-hidden="true" />
                  로그아웃
                  <span className="ml-auto truncate text-ink-soft">{userLabel}</span>
                </button>
              </li>
            )}
          </ul>
        </div>
      )}

      <nav
        aria-label="주요 메뉴"
        className="border-t border-line bg-card pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_12px_rgba(13,51,38,0.05)]"
      >
        <ul className="grid h-16 grid-cols-5">
          {TAB_ITEMS.map(({ href, label, shortLabel, icon: Icon }) => {
            const active = isActiveNav(pathname, href)
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-label={label}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setOpen(false)}
                  className={`app-focus flex h-full flex-col items-center justify-center gap-0.5 ${active ? 'text-brand-700' : 'text-ink-soft'}`}
                >
                  <TabIcon active={active}>
                    <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
                  </TabIcon>
                  <span className={`text-[11px] leading-tight ${active ? 'font-semibold' : 'font-medium'}`}>
                    {shortLabel ?? label}
                  </span>
                </Link>
              </li>
            )
          })}
          <li>
            <button
              type="button"
              aria-expanded={open}
              aria-controls={sheetId}
              onClick={() => setOpen((value) => !value)}
              className={`app-focus flex h-full w-full flex-col items-center justify-center gap-0.5 ${
                moreActive || open ? 'text-brand-700' : 'text-ink-soft'
              }`}
            >
              <TabIcon active={moreActive}>
                <Ellipsis size={20} strokeWidth={1.75} aria-hidden="true" />
              </TabIcon>
              <span className={`text-[11px] leading-tight ${moreActive ? 'font-semibold' : 'font-medium'}`}>더보기</span>
            </button>
          </li>
        </ul>
      </nav>
    </div>
  )
}

/** 선택된 탭은 짙은 초록 원 (사이드바와 같은 표시, 좁은 화면이라 조금 작게 36px) */
function TabIcon({ active, children }: { active: boolean; children: ReactNode }) {
  return (
    <span
      className={`flex size-9 items-center justify-center rounded-full transition-colors ${active ? 'bg-brand-700 text-white' : ''}`}
    >
      {children}
    </span>
  )
}
