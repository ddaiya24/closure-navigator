import { describe, expect, it } from 'vitest'
import { createMockDiagnosis } from '@/lib/shared/diagnosis/mockDiagnosis'
import { STAGES } from '../data/stages'
import type { RoadmapItem, StageId } from '../data/types'
import type { RoadmapStageGroup } from '../logic/buildRoadmap'
import type { ItemStatus, RoadmapProgress } from '../logic/progress'
import {
  countByFilter,
  filterStages,
  findCurrentStageId,
  findNearestDeadline,
  findUrgentItems,
  isStageComplete,
  isStageOpen,
  matchesFilter,
  setStageOpen,
  splitOverdueIds,
  visibleFilters,
  type FilterIds,
} from '../logic/stageView'
import { findNextWeekItems, findOverdueItems, findThisWeekItems } from '../logic/stats'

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
    const progress = progressOf({ 'decide.a': 'done', 'decide.b': 'skipped' })
    expect(findCurrentStageId(groups, progress)).toBe('lease')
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

describe('단계 펼침', () => {
  it('기본은 현재 단계만 펼침', () => {
    expect(isStageOpen('lease', 'lease', {})).toBe(true)
    expect(isStageOpen('tax', 'lease', {})).toBe(false)
  })

  it('사용자가 정한 값이 우선 (현재 단계도 접을 수 있음)', () => {
    const overrides = setStageOpen(setStageOpen({}, 'tax', true), 'lease', false)
    expect(isStageOpen('tax', 'lease', overrides)).toBe(true)
    expect(isStageOpen('lease', 'lease', overrides)).toBe(false)
  })

  it('setStageOpen은 원래 기록을 바꾸지 않는다', () => {
    const before = { tax: true }
    setStageOpen(before, 'tax', false)
    expect(before).toEqual({ tax: true })
  })
})

describe('가장 가까운 마감', () => {
  const deadlines = new Map([
    ['lease.c', { daysLeft: 0 }],
    ['lease.d', { daysLeft: 3 }],
    ['lease.e', { daysLeft: 30 }],
    ['tax.f', { daysLeft: -30 }],
  ])

  it('끝나지 않은 항목 중 오늘 이후 가장 이른 마감', () => {
    expect(findNearestDeadline(groups[1].items, progressOf({}), deadlines)).toEqual({ daysLeft: 0 })
    expect(findNearestDeadline(groups[1].items, progressOf({ 'lease.c': 'done' }), deadlines)).toEqual({ daysLeft: 3 })
  })

  it('지난 마감은 빼고, 없으면 null', () => {
    expect(findNearestDeadline([groups[2].items[0]], progressOf({}), deadlines)).toBeNull()
    expect(findNearestDeadline(groups[0].items, progressOf({}), deadlines)).toBeNull()
  })
})

describe('할 일 필터', () => {
  const progress = progressOf({ 'lease.e': 'done', 'decide.b': 'skipped' })
  // 요약 카드와 같은 계산: 이번 주 = findThisWeekItems, 마감 임박 = 그중 꼭 지켜야 하는 기한
  const thisWeek = findThisWeekItems(groups, progress, diagnosis, new Set(), TODAY)
  const urgent = findUrgentItems(thisWeek)
  const weekIds = new Set(thisWeek.map((e) => e.item.id))
  const urgentIds = new Set(urgent.map((e) => e.item.id))
  const overdue = findOverdueItems(groups, progress, diagnosis, new Set(), TODAY)
  const ids: FilterIds = { week: weekIds, urgent: urgentIds, ...splitOverdueIds(overdue) }
  const none: FilterIds = { week: new Set(), urgent: new Set(), overdue: new Set(), late: new Set() }

  it('이번 주는 오늘~7일 마감(권장 포함), 마감 임박은 그중 꼭 지켜야 하는 기한만', () => {
    // 오늘 2/10 기준: c 2/12(D-2, 필수), d 2/15(D-5, 권장), g 2/17(D-7, 필수). e 3/14는 7일 밖, f는 지남
    expect([...weekIds].sort()).toEqual(['lease.c', 'lease.d', 'tax.g'])
    expect([...urgentIds].sort()).toEqual(['lease.c', 'tax.g'])
  })

  it('미완료는 완료·해당 없음 제외 (진행 중 포함)', () => {
    const p = progressOf({ 'decide.a': 'doing', 'decide.b': 'done' })
    expect(matchesFilter('open', groups[0].items[0], p, ids)).toBe(true)
    expect(matchesFilter('open', groups[0].items[1], p, ids)).toBe(false)
  })

  it('맞는 항목이 있는 단계만, 맞는 항목만 남긴다', () => {
    const filtered = filterStages(groups, 'urgent', progress, ids)
    expect(filtered.map((s) => [s.group.stage.id, s.items.map((i) => i.id)])).toEqual([
      ['lease', ['lease.c']],
      ['tax', ['tax.g']],
    ])
    expect(filterStages(groups, 'all', progress, ids)).toHaveLength(3)
  })

  it('맞는 항목이 없으면 빈 목록', () => {
    expect(filterStages(groups, 'urgent', progress, none)).toEqual([])
  })

  it('탭 개수는 요약 카드 숫자와 같다', () => {
    const counts = countByFilter(groups, progress, ids)
    expect(counts).toEqual({ all: 7, open: 5, week: thisWeek.length, urgent: urgent.length, overdue: 1, late: 0 })
  })

  it('마감 지남은 꼭 지켜야 하는 기한만, 권장 시점은 권장 시점 지남으로', () => {
    // tax.f(필수)는 30일 전 마감. 권장 항목을 하나 지난 것으로 만든다
    const lateGroups = [...groups, group('after', [item('z', 'after', -20, true)])]
    const split = splitOverdueIds(findOverdueItems(lateGroups, progress, diagnosis, new Set(), TODAY))
    expect([...split.overdue]).toEqual(['tax.f'])
    expect([...split.late]).toEqual(['after.z'])
  })

  it('마감 지남·권장 시점 지남 필터는 항목이 있거나 켜져 있을 때만 필터 줄에 보인다', () => {
    const base = { all: 7, open: 5, week: 2, urgent: 1, overdue: 0, late: 0 }
    expect(visibleFilters(base, 'all').map((f) => f.id)).toEqual(['all', 'open', 'week', 'urgent'])
    expect(visibleFilters({ ...base, overdue: 1 }, 'all').map((f) => f.id)).toContain('overdue')
    expect(visibleFilters(base, 'late').map((f) => f.id)).toContain('late')
  })
})

describe('다음 주 할 일', () => {
  it('끝나지 않은 항목 중 마감이 8~14일 뒤 (이번 주와 겹치지 않음)', () => {
    // 오늘 2/10: 폐업일(2/12) + 6일 = 2/18(D-8), + 12일 = 2/24(D-14), + 13일 = 2/25(D-15)
    const next = [group('report', [item('n1', 'report', 6), item('n2', 'report', 12), item('n3', 'report', 13), item('w', 'report', 5)])]
    const result = findNextWeekItems(next, progressOf({}), diagnosis, new Set(), TODAY)
    expect(result.map((e) => [e.item.id, e.daysLeft])).toEqual([
      ['report.n1', 8],
      ['report.n2', 14],
    ])
  })
})
