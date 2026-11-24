import { useState } from 'react'
import type { RoadmapItem } from '@/lib/roadmap/data/types'
import { checkDependencies, type DependencyCheck } from '@/lib/roadmap/logic/dependencies'
import type { ItemStatus, RoadmapProgress } from '@/lib/roadmap/logic/progress'

interface PendingDone {
  item: RoadmapItem
  check: DependencyCheck
}

/**
 * 상세 패널 열기·닫기와 상태 변경 흐름.
 * 완료로 바꿀 때 선행 항목이 남아 있으면 바로 바꾸지 않고 경고 모달을 띄운다.
 * 경고일 뿐 차단이 아니므로 '그래도 완료 처리'를 누르면 그대로 완료한다.
 */
export function useRoadmapInteractions(
  items: readonly RoadmapItem[],
  progress: RoadmapProgress,
  setStatus: (itemId: string, status: ItemStatus) => unknown,
) {
  const [openItemId, setOpenItemId] = useState<string | null>(null)
  const [pendingDone, setPendingDone] = useState<PendingDone | null>(null)
  const [overdueListOpen, setOverdueListOpen] = useState(false)

  const requestStatus = (item: RoadmapItem, status: ItemStatus) => {
    if (status === 'done') {
      const check = checkDependencies(item.id, progress, items)
      if (!check.ok) {
        setPendingDone({ item, check })
        return
      }
    }
    setStatus(item.id, status)
  }

  return {
    openItemId,
    /** 상세 패널을 연다 (모아 보기 창이 열려 있으면 닫는다) */
    openItem: (itemId: string) => {
      setOverdueListOpen(false)
      setOpenItemId(itemId)
    },
    closeItem: () => setOpenItemId(null),
    pendingDone,
    overdueListOpen,
    showOverdueList: () => setOverdueListOpen(true),
    closeOverdueList: () => setOverdueListOpen(false),
    requestStatus,
    /** '그래도 완료 처리' */
    confirmDone: () => {
      if (pendingDone) setStatus(pendingDone.item.id, 'done')
      setPendingDone(null)
    },
    /** 경고 모달 닫기 (상태는 그대로) */
    cancelDone: () => setPendingDone(null),
    /** '먼저 할 항목 보기': 경고를 닫고 선행 항목의 상세를 연다 */
    showBlocker: (itemId: string) => {
      setPendingDone(null)
      setOpenItemId(itemId)
    },
  }
}
