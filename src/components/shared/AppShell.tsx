'use client'

import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { ROUTES } from '@/lib/shared/routes'
import { UNAVAILABLE_MESSAGE } from './appMenu'
import { AppToastContext } from './hooks/useAppToast'
import { useToast } from './hooks/useToast'
import { MobileTabBar } from './MobileTabBar'
import { Sidebar } from './Sidebar'
import { Toast } from './Toast'

/**
 * 모든 페이지의 바깥 틀 (루트 레이아웃에서 그린다, 2026-11-30 상단 바 AppNav를 대신함).
 * - 홈('/'): 사이드바 없이 페이지만 (홈은 머리 띠 안에 흰 로고가 있다)
 * - 그 밖의 페이지: 넓은 화면은 왼쪽 고정 사이드바(92px) + 그만큼 오른쪽에서 시작하는 본문,
 *   좁은 화면(768px 미만)은 하단 탭 바 + 탭 바에 가리지 않도록 본문 아래 여백
 * 페이지 폴더를 route group으로 옮기지 않으려고(팀원 폴더 경로 유지) 주소로 나눈다. 주소는 서버 HTML 단계에서도 알 수 있어 깜빡이지 않는다.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? ''
  const toast = useToast()
  const withNav = pathname !== ROUTES.home
  const showUnavailable = () => toast.show(UNAVAILABLE_MESSAGE)

  return (
    <AppToastContext.Provider value={toast.show}>
      {withNav ? (
        <>
          <Sidebar pathname={pathname} onUnavailable={showUnavailable} />
          <div className="pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0 md:pl-[92px]">{children}</div>
          <MobileTabBar pathname={pathname} onUnavailable={showUnavailable} />
        </>
      ) : (
        children
      )}
      <Toast message={toast.message} withNav={withNav} />
    </AppToastContext.Provider>
  )
}
