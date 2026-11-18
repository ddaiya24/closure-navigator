import type { Metadata } from 'next'
import { RoadmapWithSupport } from '@/components/support'

export const metadata: Metadata = {
  title: '폐업 로드맵 · 폐업 내비게이터',
}

export default function Page() {
  // 지원제도 매칭 결과를 할 일로 더한 로드맵 (로드맵 공개 API의 extraItems·relatedLinks로 연결)
  return <RoadmapWithSupport />
}
