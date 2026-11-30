import { useEffect, useMemo, useRef, useState } from 'react'
import type { RoadmapItem, StageId } from '@/lib/roadmap/data/types'
import type { RoadmapStageGroup } from '@/lib/roadmap/logic/buildRoadmap'
import type { RoadmapProgress } from '@/lib/roadmap/logic/progress'
import {
  countStageFilters,
  findCurrentStageId,
  matchesStageFilter,
  resolveSelectedStageId,
  type StageFilter,
} from '@/lib/roadmap/logic/stageView'

const ITEM_HASH = '#rm-item-'

/**
 * 단계 목록에서 고른 단계 · 그 단계 카드의 필터 · 특정 항목으로 이동 (2026-11-30 디자인 개편).
 * - 처음에는 현재 단계(끝나지 않은 항목이 있는 가장 앞 단계)를 보여 준다. 고른 단계는 이번 방문 동안만 기억한다
 * - 단계를 바꾸면 필터는 '전체'로 돌아간다
 * - 주소 #rm-item-○○(캘린더 '로드맵에서 보기')로 오면 그 항목의 단계를 고르고 그 줄로 스크롤
 */
export function useStageView(
  groups: readonly RoadmapStageGroup[],
  items: readonly RoadmapItem[],
  progress: RoadmapProgress,
  thisWeekIds: ReadonlySet<string>,
) {
  const [chosen, setChosen] = useState<StageId | null>(null)
  const [filter, setFilter] = useState<StageFilter>('all')
  /** 단계를 바꾼 뒤(다음 그리기 후) 스크롤할 항목 */
  const pendingScroll = useRef<string | null>(null)

  const currentStageId = findCurrentStageId(groups, progress)
  const selectedId = resolveSelectedStageId(chosen, groups, currentStageId)
  const selected = groups.find((group) => group.stage.id === selectedId) ?? null

  const counts = useMemo(
    () => countStageFilters(selected?.items ?? [], progress, thisWeekIds),
    [selected, progress, thisWeekIds],
  )
  const visibleItems = useMemo(
    () => (selected?.items ?? []).filter((item) => matchesStageFilter(filter, item, progress, thisWeekIds)),
    [selected, filter, progress, thisWeekIds],
  )

  const selectStage = (stageId: StageId) => {
    setChosen(stageId)
    setFilter('all')
  }

  const scrollToItem = (itemId: string) => {
    const row = document.getElementById(`rm-item-${itemId}`)
    if (!row) return false
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    row.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
    return true
  }

  /** 그 항목이 보이게(단계 고르기·필터 끄기) 한 뒤 그 줄로 스크롤 */
  const revealItem = (itemId: string) => {
    const item = items.find((entry) => entry.id === itemId)
    if (!item) return
    if (item.stageId === selectedId && filter === 'all' && scrollToItem(itemId)) return
    pendingScroll.current = itemId
    selectStage(item.stageId)
  }

  // 단계를 바꾼 다음 그리기가 끝나면 스크롤
  useEffect(() => {
    if (pendingScroll.current && scrollToItem(pendingScroll.current)) pendingScroll.current = null
  })

  // 주소의 #rm-item-○○: 처음 열 때와 주소 조각이 바뀔 때 (최신 revealItem을 ref로 불러 진행 상태가 바뀔 때마다 다시 스크롤하지 않게)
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

  return { currentStageId, selected, selectStage, filter, setFilter, counts, visibleItems, revealItem }
}
