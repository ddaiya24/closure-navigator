'use client'

import { useRouter } from 'next/navigation'
import { RoadmapPage } from '@/components/roadmap'
import type { StructuredProgramEntry } from '@/lib/support/logic/structuredPrograms'
import { useSupportRoadmapLinks } from './hooks/useSupportRoadmapLinks'

/**
 * 지원제도 매칭 결과를 할 일로 더한 로드맵 화면.
 * 로드맵과는 공개 API(RoadmapPage의 extraItems·relatedLinks·onNavigate)로만 연결한다.
 * 진단 정보·추가 질문 답이 바뀌면 다시 계산한다 (서버 렌더링 중에는 진단 정보가 없어 추가 항목도 없다).
 * 항목 상세의 '○○로 이동' 버튼은 같은 앱의 해당 화면으로 넘어간다 (2026-11-25 연결).
 * @param structured AI 구조화 공고 (page.tsx가 서버에서 읽어 넘김). 없으면 직접 입력한 제도만
 */
export function RoadmapWithSupport({ structured }: { structured?: readonly StructuredProgramEntry[] }) {
  const links = useSupportRoadmapLinks(structured)
  const router = useRouter()
  return <RoadmapPage extraItems={links.extraItems} relatedLinks={links.relatedLinks} onNavigate={(path) => router.push(path)} />
}
