'use client'

import { useEffect } from 'react'
import { todayString } from '@/lib/shared/deadline'
import type { Diagnosis } from '@/lib/shared/diagnosis'
import type { SupportExtraInfo, SupportProgram } from '@/lib/support/data/types'
import { getSupportCalendarEvents } from '@/lib/support/logic/calendarEvents'
import { getExpectedSupport } from '@/lib/support/logic/estimate'
import { saveSupportCalendarEvents } from '@/lib/support/store/calendarEventsStore'
import { saveSupportEstimate } from '@/lib/support/store/estimateStore'

/**
 * 다른 기능이 읽는 사본을 브라우저 저장소에 갱신한다.
 * - 예상 수령액 → closure-navigator:support-estimate:v1 (재무·세금 시뮬레이터)
 * - 신청 마감일 이벤트 → closure-navigator:calendar-events:support:v1 (캘린더)
 * 진단 정보·추가 질문 답·확정한 제도가 바뀔 때마다 다시 저장한다. 지원제도 화면과 로드맵 화면 양쪽에서 쓴다.
 * 진단 정보가 없으면(또는 브라우저가 이어받기 전이면) 아무것도 하지 않는다.
 * @param programs 판정할 제도 (직접 입력 + AI 구조화 공고, useSupportPrograms)
 * @param confirmedIds 사용자가 '지원제도 확정'을 누른 제도 id (확정한 제도는 '받을 수 있음'처럼 다룬다)
 */
export function useSyncSupportExports(
  diagnosis: Diagnosis | null,
  extraInfo: SupportExtraInfo,
  programs: readonly SupportProgram[],
  confirmedIds: readonly string[],
) {
  useEffect(() => {
    if (!diagnosis) return
    const today = todayString()
    saveSupportEstimate(getExpectedSupport(diagnosis, extraInfo, today, programs, confirmedIds), today)
    saveSupportCalendarEvents(getSupportCalendarEvents(diagnosis, extraInfo, today, programs, confirmedIds))
  }, [diagnosis, extraInfo, programs, confirmedIds])
}
