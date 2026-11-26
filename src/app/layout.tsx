import type { Metadata } from 'next'
import { Noto_Sans_KR, Source_Code_Pro } from 'next/font/google'
import type { ReactNode } from 'react'
import { AppNav } from '@/components/shared/AppNav'
import './globals.css'

// 팀 공통 루트 레이아웃 (2026-11-24 main 통합). 모든 페이지 위에 공통 메뉴(AppNav)를 그린다.
// 글꼴 (2026-11-25 Stitch 디자인): 본문 Noto Sans KR, 날짜·숫자 표시 Source Code Pro.
// next/font가 빌드할 때 글꼴 파일을 받아 이 앱에서 직접 제공한다(브라우저가 구글 서버에 요청하지 않음).
const notoSansKr = Noto_Sans_KR({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  preload: false,
  variable: '--font-noto-sans-kr',
})

const sourceCodePro = Source_Code_Pro({
  subsets: ['latin'],
  weight: ['500', '600'],
  display: 'swap',
  variable: '--font-source-code-pro',
})

export const metadata: Metadata = {
  title: '폐업 내비게이터',
  description: '폐업할 때 해야 할 일을 순서와 마감일에 맞춰 안내해요.',
  icons: { icon: '/favicon.svg' },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={`${notoSansKr.variable} ${sourceCodePro.variable}`}>
      <body>
        <AppNav />
        {children}
      </body>
    </html>
  )
}
