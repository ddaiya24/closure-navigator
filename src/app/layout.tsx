import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import './globals.css'

// 팀 공통 루트 레이아웃 (2026-11-24 main 통합). 공통 헤더·내비게이션은 홈 화면을 정할 때 추가한다.
export const metadata: Metadata = {
  title: '폐업 내비게이터',
  description: '폐업할 때 해야 할 일을 순서와 마감일에 맞춰 안내해요.',
  icons: { icon: '/favicon.svg' },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  )
}
