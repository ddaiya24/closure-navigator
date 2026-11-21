import type { Metadata } from 'next'
import type { ReactNode } from 'react'
export const metadata:Metadata={title:'다음걸음 · 일정 캘린더',description:'폐업 준비 일정과 중요 일정 D-day'}
// Standalone calendar shell only. Do not replace the team's root layout with this file.
export default function RootLayout({children}:{children:ReactNode}){return <html lang="ko"><body style={{margin:0}}>{children}</body></html>}
