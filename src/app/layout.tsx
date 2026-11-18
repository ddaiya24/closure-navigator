import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import './globals.css'

// 로드맵 모듈 단독 실행용 루트 레이아웃. 팀 공통 레이아웃이 확정되면 이 파일은 공통 레이아웃으로 대체한다.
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
