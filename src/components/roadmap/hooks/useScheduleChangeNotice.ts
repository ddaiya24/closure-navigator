import { useState } from 'react'
import { getHolidays, todayString } from '@/lib/shared/deadline'
import type { Diagnosis } from '@/lib/shared/diagnosis'
import type { RoadmapStageGroup } from '@/lib/roadmap/logic/buildRoadmap'
import type { RoadmapProgress } from '@/lib/roadmap/logic/progress'
import { findNewlyOverdue } from '@/lib/roadmap/logic/stats'

/**
 * 폐업일이 바뀌어 새로 마감이 지난 항목을 기억한다.
 * 이 화면에서 바꾸든 다른 탭에서 바꾸든, 진단 정보의 폐업일이 바뀌면 감지한다.
 * 이후 완료·해당 없음으로 바꾼 항목은 목록에서 빠진다 (overdueIds로 지금도 지났는지 다시 거른다).
 */
export function useScheduleChangeNotice(
  diagnosis: Diagnosis,
  groups: readonly RoadmapStageGroup[],
  progress: RoadmapProgress,
  overdueIds: ReadonlySet<string>,
) {
  const [previous, setPrevious] = useState(diagnosis)
  const [newlyOverdueIds, setNewlyOverdueIds] = useState<readonly string[]>([])

  // 이전 렌더링의 진단 정보와 비교한다 (React 권장 방식: 렌더링 중 이전 값 비교 후 상태 갱신)
  if (previous !== diagnosis) {
    if (previous.closureDate !== diagnosis.closureDate) {
      const newly = findNewlyOverdue(groups, progress, previous, diagnosis, getHolidays(), todayString())
      setNewlyOverdueIds(newly.map((entry) => entry.item.id))
    }
    setPrevious(diagnosis)
  }

  return {
    /** 일정 변경으로 마감이 지났고, 아직도 끝나지 않은 항목 ID */
    ids: newlyOverdueIds.filter((id) => overdueIds.has(id)),
    dismiss: () => setNewlyOverdueIds([]),
  }
}
