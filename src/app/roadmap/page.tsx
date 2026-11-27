import type { Metadata } from 'next'
import { RoadmapWithSupport } from '@/components/support'
import { loadStructuredPrograms } from '@/lib/support/server/loadStructuredPrograms'

export const metadata: Metadata = {
  title: '폐업 로드맵 · Feather Close',
}

export default async function Page() {
  // 지원제도 매칭 결과를 할 일로 더한 로드맵 (로드맵 공개 API의 extraItems·relatedLinks로 연결)
  // AI 구조화 공고도 판정에 넣는다 (서버에서 파일로 읽음, 없으면 빈 목록)
  return <RoadmapWithSupport structured={await loadStructuredPrograms()} />
}
