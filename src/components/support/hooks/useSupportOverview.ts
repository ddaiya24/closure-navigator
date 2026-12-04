'use client'

import { useMemo } from 'react'
import { useDiagnosis } from '@/components/shared/hooks/useDiagnosis'
import { todayString } from '@/lib/shared/deadline'
import { estimateMatches, type SupportEstimate } from '@/lib/support/logic/estimate'
import { applyConfirmed } from '@/lib/support/logic/confirmed'
import { matchAll, type MatchGroups } from '@/lib/support/logic/match'
import type { StructuredProgramEntry } from '@/lib/support/logic/structuredPrograms'
import { toRoadmapItems, type SupportRoadmapLinks } from '@/lib/support/logic/toRoadmapItems'
import { useSupportConfirmed } from './useSupportConfirmed'
import { useSupportExtraInfo } from './useSupportExtraInfo'
import { useSupportPrograms } from './useSupportPrograms'
import { useSyncSupportExports } from './useSyncSupportExports'

const NO_LINKS: SupportRoadmapLinks = { extraItems: [], relatedLinks: {} }

export interface SupportOverview {
  /** 로드맵 할 일(extraItems)·관련 링크(relatedLinks). 로드맵·캘린더·대시보드가 같은 값을 쓴다 */
  links: SupportRoadmapLinks
  /** 판정 결과 (받을 수 있음 / 확인 필요 / 해당 없음). 사용자가 확정한 제도는 받을 수 있음에 들어간다. 진단 정보가 없으면 null */
  groups: MatchGroups | null
  /** '받을 수 있음'(확정한 제도 포함) 제도의 예상 금액. 진단 정보가 없으면 null */
  estimate: SupportEstimate | null
}

/**
 * 지원제도 판정을 한 번만 해서 로드맵 연결값·판정 결과·예상 금액을 함께 돌려준다 (2026-11-30, 대시보드용으로 분리).
 * 진단 정보·추가 질문 답이 바뀌면 다시 계산하고, 재무·캘린더가 읽는 저장 사본도 갱신한다.
 * @param structured AI 구조화 공고 (page.tsx가 서버에서 읽어 넘김). 없으면 직접 입력한 제도만
 */
export function useSupportOverview(structured?: readonly StructuredProgramEntry[]): SupportOverview {
  const { diagnosis } = useDiagnosis()
  const { extraInfo } = useSupportExtraInfo()
  const { programs } = useSupportPrograms(structured)
  const { confirmed } = useSupportConfirmed()

  // 진단 정보를 바꿔도 재무 시뮬레이터·캘린더가 읽는 사본이 갱신되게 한다
  useSyncSupportExports(diagnosis, extraInfo, programs, confirmed)

  return useMemo(() => {
    if (!diagnosis) return { links: NO_LINKS, groups: null, estimate: null }
    const groups = applyConfirmed(matchAll(programs, diagnosis, extraInfo, todayString()), confirmed)
    return {
      links: toRoadmapItems(groups, programs),
      groups,
      estimate: estimateMatches(groups.eligible, programs, diagnosis, extraInfo),
    }
  }, [diagnosis, extraInfo, programs, confirmed])
}
