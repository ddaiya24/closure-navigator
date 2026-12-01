import type { Metadata } from 'next'
import { Source_Code_Pro } from 'next/font/google'
import localFont from 'next/font/local'
import type { ReactNode } from 'react'
import { AppShell } from '@/components/shared/AppShell'
import './globals.css'

// 팀 공통 루트 레이아웃 (2026-11-24 main 통합).
// 2026-11-30: 상단 바(AppNav)를 빼고 AppShell로 감싼다 — 홈('/')을 뺀 모든 페이지에 왼쪽 고정 사이드바(좁은 화면은 하단 탭 바)
// 글꼴 (2026-11-26 통일): 앱 전체 규칙은 globals.css의 '글자 규칙' 참고
// - Pretendard(본문·그 밖의 모든 글자) → --font-body / Wanted Sans(제목·핵심 숫자·버튼) → --font-wanted
//   두 파일 모두 공식 GitHub 배포본의 가변 woff2를 src/app/fonts/에 두고 직접 제공한다 (외부 CDN 없음, 라이선스 OFL 파일 동봉)
//   Pretendard v1.3.9 web/variable/woff2/PretendardVariable.woff2 (굵기 45~920)
//   Wanted Sans v1.0.3 webfonts/variable/complete/woff2/WantedSansVariable.woff2 (굵기 400~1000)
// - 날짜 도장·코드용 고정폭 Source Code Pro → --font-source-code-pro (next/font가 빌드할 때 받아 직접 제공)
// 화면에서는 이 변수를 직접 쓰지 않고 globals.css의 --font-sans / --font-display / --font-mono만 쓴다.
const pretendard = localFont({
  src: './fonts/PretendardVariable.woff2',
  weight: '45 920',
  display: 'swap',
  variable: '--font-body',
})

const wantedSans = localFont({
  src: './fonts/WantedSansVariable.woff2',
  weight: '400 1000',
  display: 'swap',
  variable: '--font-wanted',
})

const sourceCodePro = Source_Code_Pro({
  subsets: ['latin'],
  weight: ['500', '600'],
  display: 'swap',
  variable: '--font-source-code-pro',
})

export const metadata: Metadata = {
  title: 'Feather Close | 소상공인을 위한 폐업 정리 서비스',
  description: '폐업할 때 해야 할 일을 순서와 마감일에 맞춰 안내해요.',
  icons: { icon: '/favicon.svg' },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={`${pretendard.variable} ${wantedSans.variable} ${sourceCodePro.variable}`}>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  )
}
