import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { AppNav } from '@/components/shared/AppNav'
import './globals.css'

// 팀 공통 루트 레이아웃 (2026-11-24 main 통합). 모든 페이지 위에 공통 메뉴(AppNav)를 그린다.
export const metadata: Metadata = {
  title: '폐업 내비게이터',
  description: '폐업할 때 해야 할 일을 순서와 마감일에 맞춰 안내해요.',
  icons: { icon: '/favicon.svg' },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <AppNav />
        {children}
      </body>
    </html>
  )
}
