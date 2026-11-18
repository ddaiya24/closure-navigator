import type { Metadata } from 'next'
import { RoadmapPage } from '../../features/roadmap'

export const metadata: Metadata = {
  title: '폐업 로드맵 · 폐업 내비게이터',
}

export default function Page() {
  return <RoadmapPage />
}
