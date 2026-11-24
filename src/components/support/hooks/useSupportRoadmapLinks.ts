'use client'

import { useMemo } from 'react'
import { useDiagnosis } from '@/components/shared/hooks/useDiagnosis'
import { todayString } from '@/lib/shared/deadline'
import { matchAll } from '@/lib/support/logic/match'
import type { StructuredProgramEntry } from '@/lib/support/logic/structuredPrograms'
import { toRoadmapItems, type SupportRoadmapLinks } from '@/lib/support/logic/toRoadmapItems'
import { useSupportExtraInfo } from './useSupportExtraInfo'
import { useSupportPrograms } from './useSupportPrograms'
import { useSyncSupportExports } from './useSyncSupportExports'

const NO_LINKS: SupportRoadmapLinks = { extraItems: [], relatedLinks: {} }

/**
 * 지원제도 매칭 결과 → 로드맵 할 일(extraItems)·관련 링크(relatedLinks).
 * 로드맵 화면(RoadmapWithSupport)과 캘린더 화면(CalendarWithSupport)이 같은 값을 쓰도록 한 곳에서 계산한다.
 * 진단 정보·추가 질문 답이 바뀌면 다시 계산하고, 재무·캘린더가 읽는 저장 사본도 갱신한다.
 * @param structured AI 구조화 공고 (page.tsx가 서버에서 읽어 넘김). 없으면 직접 입력한 제도만
 */
export function useSupportRoadmapLinks(structured?: readonly StructuredProgramEntry[]): SupportRoadmapLinks {
  const { diagnosis } = useDiagnosis()
  const { extraInfo } = useSupportExtraInfo()
  const { programs } = useSupportPrograms(structured)

  // 진단 정보를 바꿔도 재무 시뮬레이터·캘린더가 읽는 사본이 갱신되게 한다
  useSyncSupportExports(diagnosis, extraInfo, programs)

  return useMemo(
    () =>
      diagnosis ? toRoadmapItems(matchAll(programs, diagnosis, extraInfo, todayString()), programs) : NO_LINKS,
    [diagnosis, extraInfo, programs],
  )
}
