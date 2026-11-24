import { useSyncExternalStore } from 'react'
import { todayString } from '@/lib/shared/deadline'
import { setItemStatus, toggleChecklistItem, type ItemStatus, type RoadmapProgress } from '@/lib/roadmap/logic/progress'
import {
  clearRoadmapProgress,
  getRoadmapProgress,
  subscribeRoadmapProgress,
  updateRoadmapProgress,
} from '@/lib/roadmap/store/progressStore'

const EMPTY: RoadmapProgress = Object.freeze({})

function setStatus(itemId: string, status: ItemStatus) {
  return updateRoadmapProgress((p) => setItemStatus(p, itemId, status, todayString()))
}

function toggleCheck(itemId: string, text: string) {
  return updateRoadmapProgress((p) => toggleChecklistItem(p, itemId, text, todayString()))
}

/**
 * 로드맵 진행 상태를 React 컴포넌트에서 쓰는 훅.
 * 어느 컴포넌트에서 바꿔도 이 훅을 쓰는 모든 컴포넌트가 함께 갱신된다.
 *
 * const { progress, setStatus } = useRoadmapProgress()
 * setStatus('lease.notify-landlord', 'done')
 *
 * 완료 처리 전 선행 항목 경고는 checkDependencies로 따로 보여준다 (setStatus는 막지 않는다).
 */
export function useRoadmapProgress() {
  const progress = useSyncExternalStore(subscribeRoadmapProgress, getRoadmapProgress, () => EMPTY)
  return {
    /** 항목 ID → 진행 상태. 기록이 없는 항목은 'todo' */
    progress,
    /** 항목 상태를 바꾼다 (바뀐 날짜는 오늘로 기록) */
    setStatus,
    /** 준비물 체크를 켜고 끈다 */
    toggleCheck,
    /** 진행 상태를 모두 지운다 */
    clear: clearRoadmapProgress,
  }
}
