import type { Metadata } from 'next'
import { SupportPage } from '@/components/support'

export const metadata: Metadata = {
  title: '지원제도 매칭 · 폐업 내비게이터',
}

export default function Page() {
  return <SupportPage />
}
