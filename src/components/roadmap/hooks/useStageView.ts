import { useEffect, useMemo, useRef, useState } from 'react'
import type { RoadmapItem, StageId } from '@/lib/roadmap/data/types'
import type { RoadmapStageGroup } from '@/lib/roadmap/logic/buildRoadmap'
import type { RoadmapProgress } from '@/lib/roadmap/logic/progress'
import {
  countByFilter,
  filterStages,
  findCurrentStageId,
  isStageOpen,
  setStageOpen,
  type FilterIds,
  type ItemFilter,
  type StageOpenOverrides,
} from '@/lib/roadmap/logic/stageView'
import { getStageOpen, saveStageOpen } from '@/lib/roadmap/store/stageOpenStore'

const ITEM_HASH = '#rm-item-'

/**
 * 단계 접기·할 일 필터·특정 항목으로 이동 (2026-11-30).
 * - 기본은 현재 단계만 펼침. 사용자가 펼치고 접은 단계는 브라우저에 기억한다 (stageOpenStore)
 * - 필터를 켜면 맞는 항목이 있는 단계만, 펼친 채로 보여 준다 (접기 기록은 그대로 두고 화면에만 적용)
 * - 주소 #rm-item-○○(캘린더 '로드맵에서 보기', 요약 카드 '이번 주 할 일')로 오면 그 단계를 펼치고 그 줄로 스크롤
 * 로드맵 화면은 진단 정보가 있을 때만(브라우저에서만) 그려지므로 저장소를 처음 상태에서 바로 읽어도 된다.
 */
export function useStageView(
  groups: readonly RoadmapStageGroup[],
  items: readonly RoadmapItem[],
  progress: RoadmapProgress,
  /** 필터별 항목 ID (요약 카드와 같은 계산 결과) */
  ids: FilterIds,
) {
  const [overrides, setOverrides] = useState<StageOpenOverrides>(getStageOpen)
  const [filter, setFilter] = useState<ItemFilter>('all')
  /** 단계를 펼친 뒤(다음 그리기 후) 스크롤할 항목 */
  const pendingScroll = useRef<string | null>(null)

  const currentStageId = findCurrentStageId(groups, progress)
  const counts = useMemo(() => countByFilter(groups, progress, ids), [groups, progress, ids])
  const filtered = useMemo(
    () => (filter === 'all' ? null : filterStages(groups, filter, progress, ids)),
    [filter, groups, progress, ids],
  )

  const updateOverrides = (stageId: StageId, open: boolean) => {
    setOverrides((current) => {
      const next = setStageOpen(current, stageId, open)
      saveStageOpen(next)
      return next
    })
  }

  const scrollToItem = (itemId: string) => {
    const row = document.getElementById(`rm-item-${itemId}`)
    if (!row) return false
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    row.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
    return true
  }

  /** 그 항목이 보이게(필터 끄기·단계 펼치기) 한 뒤 그 줄로 스크롤 */
  const revealItem = (itemId: string) => {
    const item = items.find((entry) => entry.id === itemId)
    if (!item) return
    const visibleNow = filter === 'all' && isStageOpen(item.stageId, currentStageId, overrides)
    if (visibleNow && scrollToItem(itemId)) return
    pendingScroll.current = itemId
    setFilter('all')
    updateOverrides(item.stageId, true)
  }

  // 단계를 펼친 다음 그리기가 끝나면 스크롤
  useEffect(() => {
    if (pendingScroll.current && scrollToItem(pendingScroll.current)) pendingScroll.current = null
  })

  // 주소의 #rm-item-○○: 처음 열 때와 주소 조각이 바뀔 때 (최신 revealItem을 ref로 불러 항목이 바뀔 때마다 다시 스크롤하지 않게)
  const revealRef = useRef(revealItem)
  useEffect(() => {
    revealRef.current = revealItem
  })
  useEffect(() => {
    const onHash = () => {
      if (window.location.hash.startsWith(ITEM_HASH)) {
        revealRef.current(decodeURIComponent(window.location.hash.slice(ITEM_HASH.length)))
      }
    }
    onHash()
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  return {
    filter,
    setFilter,
    counts,
    /** 필터 중이면 맞는 단계·항목만, 아니면 null (전체 단계를 접기 규칙대로) */
    filtered,
    /**
     * 요약 카드 숫자에서: 그 필터를 켠다(이미 켜져 있으면 끈다).
     * 켤 때 필터 줄이 화면 아래쪽에 있으면(좁은 화면) 그 줄까지 내려 준다
     */
    showFilter: (next: ItemFilter) => {
      if (filter === next) {
        setFilter('all')
        return
      }
      setFilter(next)
      const bar = document.getElementById('rm-filter')
      if (bar && bar.getBoundingClientRect().top > window.innerHeight * 0.6) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        bar.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' })
      }
    },
    isOpen: (stageId: StageId) => isStageOpen(stageId, currentStageId, overrides),
    toggle: (stageId: StageId) => updateOverrides(stageId, !isStageOpen(stageId, currentStageId, overrides)),
    revealItem,
  }
}
