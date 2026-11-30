import { describe, expect, it } from 'vitest'
import { createMockDiagnosis } from '@/lib/shared/diagnosis/mockDiagnosis'
import { STAGES } from '../data/stages'
import type { RoadmapItem, StageId } from '../data/types'
import type { RoadmapStageGroup } from '../logic/buildRoadmap'
import type { ItemStatus, RoadmapProgress } from '../logic/progress'
import {
  countStageFilters,
  findCurrentStageId,
  findNextItem,
  findUrgentItems,
  isStageComplete,
  matchesStageFilter,
  resolveSelectedStageId,
} from '../logic/stageView'
import { findThisWeekItems } from '../logic/stats'

const TODAY = '2027-02-10'
// 폐업 예정일 2027-02-12(금)
const diagnosis = { ...createMockDiagnosis('2026-11-12'), closureDate: '2027-02-12' }

function item(id: string, stageId: StageId, offset?: number, recommended = false): RoadmapItem {
  return {
    id: `${stageId}.${id}`,
    stageId,
    title: id,
    summary: id,
    deadlineRule:
      offset === undefined
        ? undefined
        : { base: 'closureDate', kind: 'offsetDays', value: offset, shift: 'forward', recommended },
    detail: { howTo: '-', where: '-', links: [], checklist: [], caution: '-' },
    source: 'roadmap',
  }
}

const group = (stageId: StageId, items: RoadmapItem[]): RoadmapStageGroup => ({
  stage: STAGES.find((s) => s.id === stageId)!,
  items,
})

const progressOf = (statuses: Record<string, ItemStatus>): RoadmapProgress =>
  Object.fromEntries(Object.entries(statuses).map(([id, status]) => [id, { status, updatedAt: TODAY, checked: [] }]))

const groups = [
  group('decide', [item('a', 'decide'), item('b', 'decide')]),
  group('lease', [item('c', 'lease', 0), item('d', 'lease', 3, true), item('e', 'lease', 30)]),
  group('tax', [item('f', 'tax', -30), item('g', 'tax', 5)]),
]

describe('현재 단계와 완료 단계', () => {
  it('끝나지 않은 항목이 있는 가장 앞 단계가 현재 단계', () => {
    expect(findCurrentStageId(groups, progressOf({ 'decide.a': 'done', 'decide.b': 'skipped' }))).toBe('lease')
  })

  it('진행 중은 끝나지 않은 것으로 본다', () => {
    expect(findCurrentStageId(groups, progressOf({ 'decide.a': 'done', 'decide.b': 'doing' }))).toBe('decide')
  })

  it('모두 끝났으면 null', () => {
    const all = Object.fromEntries(groups.flatMap((g) => g.items).map((i) => [i.id, 'done' as const]))
    expect(findCurrentStageId(groups, progressOf(all))).toBeNull()
  })

  it('완료 단계: 모두 완료·해당 없음, 빈 단계는 아님', () => {
    const progress = progressOf({ 'decide.a': 'done', 'decide.b': 'skipped' })
    expect(isStageComplete(groups[0].items, progress)).toBe(true)
    expect(isStageComplete(groups[1].items, progress)).toBe(false)
    expect(isStageComplete([], progress)).toBe(false)
  })
})

describe('보여 줄 단계', () => {
  it('고른 단계가 있으면 그 단계', () => {
    expect(resolveSelectedStageId('tax', groups, 'lease')).toBe('tax')
  })

  it('고르지 않았거나 로드맵에 없는 단계면 현재 단계, 그것도 없으면 첫 단계', () => {
    expect(resolveSelectedStageId(null, groups, 'lease')).toBe('lease')
    expect(resolveSelectedStageId('staff', groups, 'lease')).toBe('lease')
    expect(resolveSelectedStageId(null, groups, null)).toBe('decide')
    expect(resolveSelectedStageId(null, [], null)).toBeNull()
  })
})

describe('다음 할 일', () => {
  const deadlines = new Map([
    ['lease.c', { daysLeft: 2 }],
    ['lease.d', { daysLeft: 5 }],
    ['tax.f', { daysLeft: -28 }],
  ])

  it('끝나지 않은 항목 중 마감이 가장 이른 것 (지난 마감이 먼저)', () => {
    expect(findNextItem(groups, progressOf({}), deadlines)?.item.id).toBe('tax.f')
    expect(findNextItem(groups, progressOf({ 'tax.f': 'done' }), deadlines)).toMatchObject({ item: { id: 'lease.c' }, daysLeft: 2 })
  })

  it('마감일이 있는 항목이 없으면 단계 순서상 첫 끝나지 않은 항목', () => {
    expect(findNextItem(groups, progressOf({ 'decide.a': 'done' }), new Map())).toMatchObject({ item: { id: 'decide.b' }, daysLeft: null })
  })

  it('모두 끝났으면 null', () => {
    const all = Object.fromEntries(groups.flatMap((g) => g.items).map((i) => [i.id, 'skipped' as const]))
    expect(findNextItem(groups, progressOf(all), deadlines)).toBeNull()
  })
})

describe('단계 카드 필터', () => {
  const progress = progressOf({ 'lease.e': 'done' })
  const thisWeek = findThisWeekItems(groups, progress, diagnosis, new Set(), TODAY)
  const weekIds = new Set(thisWeek.map((e) => e.item.id))

  it('이번 주는 오늘~7일 마감 (권장 포함, findThisWeekItems와 같은 계산)', () => {
    // 오늘 2/10 기준: c 2/12(D-2), d 2/15(D-5, 권장), g 2/17(D-7). e 3/14는 7일 밖, f는 지남
    expect([...weekIds].sort()).toEqual(['lease.c', 'lease.d', 'tax.g'])
  })

  it('미완료는 완료·해당 없음 제외 (진행 중 포함)', () => {
    const p = progressOf({ 'decide.a': 'doing', 'decide.b': 'done' })
    expect(matchesStageFilter('open', groups[0].items[0], p, weekIds)).toBe(true)
    expect(matchesStageFilter('open', groups[0].items[1], p, weekIds)).toBe(false)
  })

  it('탭 옆 개수는 그 단계 안에서 센다', () => {
    expect(countStageFilters(groups[1].items, progress, weekIds)).toEqual({ all: 3, open: 2, week: 2 })
  })

  it('마감 임박은 이번 주 할 일 중 꼭 지켜야 하는 기한만', () => {
    expect(findUrgentItems(thisWeek).map((e) => e.item.id).sort()).toEqual(['lease.c', 'tax.g'])
  })
})
