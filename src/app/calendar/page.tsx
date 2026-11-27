import type { Metadata } from 'next'
import { CalendarWithSupport } from '@/components/support'
import { loadStructuredPrograms } from '@/lib/support/server/loadStructuredPrograms'

export const metadata: Metadata = {
  title: '일정 캘린더 · Feather Close',
}

export default async function Page() {
  // 로드맵 화면(/roadmap)과 같은 할 일(지원제도 할 일 포함)을 마감일로 보여 준다
  return <CalendarWithSupport structured={await loadStructuredPrograms()} />
}
