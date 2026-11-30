'use client'

import type { StructuredProgramEntry } from '@/lib/support/logic/structuredPrograms'
import type { SupportRoadmapLinks } from '@/lib/support/logic/toRoadmapItems'
import { useSupportOverview } from './useSupportOverview'

/**
 * 지원제도 매칭 결과 → 로드맵 할 일(extraItems)·관련 링크(relatedLinks).
 * 로드맵 화면(RoadmapWithSupport)과 캘린더 화면(CalendarWithSupport)이 같은 값을 쓰도록 한 곳에서 계산한다.
 * 계산과 저장 사본 갱신은 useSupportOverview가 한다 (대시보드도 같은 훅을 쓴다).
 * @param structured AI 구조화 공고 (page.tsx가 서버에서 읽어 넘김). 없으면 직접 입력한 제도만
 */
export function useSupportRoadmapLinks(structured?: readonly StructuredProgramEntry[]): SupportRoadmapLinks {
  return useSupportOverview(structured).links
}
