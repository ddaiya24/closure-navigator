import type { Metadata } from 'next'
import { SupportPage } from '@/components/support'
import { loadStructuredPrograms } from '@/lib/support/server/loadStructuredPrograms'

export const metadata: Metadata = {
  title: '지원제도 매칭 · Feather Close',
}

export default async function Page() {
  // AI 구조화 공고는 서버에서 파일로 읽어 넘긴다 (파일이 없거나 비어 있으면 빈 목록)
  return <SupportPage structured={await loadStructuredPrograms()} />
}
