import type { Metadata } from 'next'
import { DashboardPage } from '@/components/dashboard'
import { loadStructuredPrograms } from '@/lib/support/server/loadStructuredPrograms'

export const metadata: Metadata = {
  title: '대시보드 · Feather Close',
}

export default async function Page() {
  // 로드맵·캘린더 화면과 같은 제도(직접 입력 + AI 구조화 공고)로 지원제도를 판정하도록 서버에서 읽어 넘긴다
  return <DashboardPage structured={await loadStructuredPrograms()} />
}
