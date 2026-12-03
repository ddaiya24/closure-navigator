'use client'

import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { ROUTES } from '@/lib/shared/routes'

/**
 * 페이지 전환 (2026-12-03). 레이아웃(사이드바)은 그대로 두고 본문만 0.35초 동안 12px 떠오르며 나타난다 (motion.css .motion-page).
 * - 홈(랜딩)과 대시보드는 자체 등장 효과가 있어 감싸지 않는다 (두 번 움직이지 않게)
 * - 같은 기능 안에서 주소가 바뀌어도(/community → /community/글) 전환되도록 주소를 key로 쓴다
 * - CSS 애니메이션이라 스크립트가 실행되기 전·실패해도 끝나면 그대로 보인다
 */
export default function Template({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? ''
  if (pathname === ROUTES.home || pathname === ROUTES.dashboard) return children
  return (
    <div key={pathname} className="motion-page">
      {children}
    </div>
  )
}
