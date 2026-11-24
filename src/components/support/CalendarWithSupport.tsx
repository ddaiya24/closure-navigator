'use client'

import { RoadmapCalendarPage } from '@/components/calendar/RoadmapCalendarPage'
import type { StructuredProgramEntry } from '@/lib/support/logic/structuredPrograms'
import { useSupportRoadmapLinks } from './hooks/useSupportRoadmapLinks'

/**
 * 로드맵 마감 일정이 보이는 캘린더 화면 (/calendar).
 * 캘린더 README대로 로드맵 화면과 같은 extraItems·relatedLinks를 넘겨, 두 화면의 할 일이 같게 한다
 * (지원제도 신청 할 일도 캘린더에 마감일과 함께 보인다).
 */
export function CalendarWithSupport({ structured }: { structured?: readonly StructuredProgramEntry[] }) {
  const links = useSupportRoadmapLinks(structured)
  return <RoadmapCalendarPage extraItems={links.extraItems} relatedLinks={links.relatedLinks} />
}
