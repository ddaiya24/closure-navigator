import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import './globals.css'

// 재무 모듈 단독 실행용 루트 레이아웃. 팀 공통 레이아웃이 확정되면 이 파일은 공통 레이아웃으로 대체한다.
export const metadata: Metadata = {
  title: '폐업 내비게이터 · 재무·세금 시뮬레이터',
  icons: { icon: '/favicon.svg' },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  )
}
