'use client'

import { useMemo } from 'react'
import { RoadmapPage } from '@/components/roadmap'
import { useDiagnosis } from '@/components/shared/hooks/useDiagnosis'
import { todayString } from '@/lib/shared/deadline'
import { SUPPORT_PROGRAMS } from '@/lib/support/data/programs'
import { matchAll } from '@/lib/support/logic/match'
import { toRoadmapItems, type SupportRoadmapLinks } from '@/lib/support/logic/toRoadmapItems'
import { useSupportExtraInfo } from './hooks/useSupportExtraInfo'
import { useSyncSupportExports } from './hooks/useSyncSupportExports'

const NO_LINKS: SupportRoadmapLinks = { extraItems: [], relatedLinks: {} }

/**
 * 지원제도 매칭 결과를 할 일로 더한 로드맵 화면.
 * 로드맵과는 공개 API(RoadmapPage의 extraItems·relatedLinks)로만 연결한다.
 * 진단 정보·추가 질문 답이 바뀌면 다시 계산한다 (서버 렌더링 중에는 진단 정보가 없어 추가 항목도 없다).
 */
export function RoadmapWithSupport() {
  const { diagnosis } = useDiagnosis()
  const { extraInfo } = useSupportExtraInfo()

  // 로드맵에서 진단 정보를 바꿔도 재무 시뮬레이터·캘린더가 읽는 사본이 갱신되게 한다
  useSyncSupportExports(diagnosis, extraInfo)

  const links = useMemo(
    () =>
      diagnosis ? toRoadmapItems(matchAll(SUPPORT_PROGRAMS, diagnosis, extraInfo, todayString()), SUPPORT_PROGRAMS) : NO_LINKS,
    [diagnosis, extraInfo],
  )

  return <RoadmapPage extraItems={links.extraItems} relatedLinks={links.relatedLinks} />
}
