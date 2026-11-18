import { describe, expect, it } from 'vitest'
import type { DeadlineRule } from '@/lib/shared/deadline'
import { getHolidays } from '@/lib/shared/deadline/holidays'
import { createMockDiagnosis } from '@/lib/shared/diagnosis/mockDiagnosis'
import { ROADMAP_ITEMS } from '../data/items'
import { STAGES } from '../data/stages'
import type { RoadmapItem, StageId } from '../data/types'
import { buildRoadmap, type RoadmapStageGroup } from '../logic/buildRoadmap'
import type { ItemStatus, RoadmapProgress } from '../logic/progress'
import {
  calculateOverallProgress,
  calculateStageProgress,
  countOverdueByLevel,
  findNewlyOverdue,
  findOverdueItems,
  findThisWeekItems,
  overdueLevel,
} from '../logic/stats'

// 폐업 예정일 2027-02-12(금), 오늘 2027-02-10(수)
const diagnosis = { ...createMockDiagnosis('2026-11-12'), closureDate: '2027-02-12' }
const TODAY = '2027-02-10'
const noHolidays: ReadonlySet<string> = new Set()

function item(id: string, stageId: StageId, offset?: number, rule?: DeadlineRule): RoadmapItem {
  return {
    id: `${stageId}.${id}`,
    stageId,
    title: id,
    summary: id,
    deadlineRule:
      rule ?? (offset === undefined ? undefined : { base: 'closureDate', kind: 'offsetDays', value: offset, shift: 'forward' }),
    detail: { howTo: '-', where: '-', links: [], checklist: [], caution: '-' },
    source: 'roadmap',
  }
}

function group(stageId: StageId, items: RoadmapItem[]): RoadmapStageGroup {
  return { stage: STAGES.find((s) => s.id === stageId)!, items }
}

function progressOf(statuses: Record<string, ItemStatus>): RoadmapProgress {
  return Object.fromEntries(Object.entries(statuses).map(([id, status]) => [id, { status, updatedAt: TODAY, checked: [] }]))
}

describe('진행률', () => {
  const groups = [
    group('decide', [item('a', 'decide'), item('b', 'decide'), item('c', 'decide')]),
    group('lease', [item('d', 'lease'), item('e', 'lease')]),
    group('tax', [item('f', 'tax'), item('g', 'tax'), item('h', 'tax'), item('i', 'tax')]),
  ]
  const progress = progressOf({
    'decide.a': 'done',
    'decide.b': 'skipped',
    'decide.c': 'doing',
    'lease.d': 'skipped',
    'lease.e': 'skipped',
    'tax.f': 'done',
  })

  it('단계별 진행률은 해당 없음(skipped)을 분모에서 뺀다', () => {
    expect(calculateStageProgress(groups, progress)).toEqual([
      { stageId: 'decide', done: 1, total: 2, percent: 50 },
      { stageId: 'lease', done: 0, total: 0, percent: 100 }, // 모두 해당 없음 → 할 일 없음
      { stageId: 'tax', done: 1, total: 4, percent: 25 },
    ])
  })

  it('전체 진행률도 해당 없음을 분모에서 뺀다', () => {
    expect(calculateOverallProgress(groups, progress)).toEqual({ done: 2, total: 6, percent: 33 })
  })

  it('아무것도 안 했으면 0%', () => {
    expect(calculateOverallProgress(groups, {}).percent).toBe(0)
  })
})

describe('이번 주 할 일과 마감 지남', () => {
  const groups = [
    group('decide', [
      item('overdue', 'decide', -10), // 02-02 → 8일 지남
      item('overdue-done', 'decide', -5), // 완료 → 빠짐
      item('overdue-skipped', 'decide', -20), // 해당 없음 → 빠짐
      item('today', 'decide', -2), // 02-10 → 오늘
      item('closure', 'decide', 0), // 02-12 → 2일 남음
      item('day7', 'decide', 5), // 02-17 → 7일 남음 (경계 포함)
      item('day9', 'decide', 7), // 02-19 → 9일 남음
      item('no-rule', 'decide'), // 마감일 없음
      item('lease', 'decide', undefined, {
        base: 'leaseEndDate',
        kind: 'offsetDays',
        value: 0,
        shift: 'forward',
      }),
    ]),
    group('tax', [item('done-this-week', 'tax', 1)]),
  ]
  const progress = progressOf({
    'decide.overdue-done': 'done',
    'decide.overdue-skipped': 'skipped',
    'decide.closure': 'doing',
    'tax.done-this-week': 'done',
  })
  const notLeased = { ...diagnosis, isLeased: false }

  it('이번 주 할 일: 오늘부터 7일 이내, 끝나지 않은 항목만 마감일 순으로', () => {
    const result = findThisWeekItems(groups, progress, notLeased, noHolidays, TODAY)
    expect(result.map((e) => [e.item.id, e.daysLeft])).toEqual([
      ['decide.today', 0],
      ['decide.closure', 2],
      ['decide.day7', 7],
    ])
  })

  it('마감 지남: 마감일이 지났고 완료·해당 없음이 아닌 항목만', () => {
    const result = findOverdueItems(groups, progress, notLeased, noHolidays, TODAY)
    expect(result.map((e) => [e.item.id, e.daysLeft])).toEqual([['decide.overdue', -8]])
    expect(result[0].deadline.date).toBe('2027-02-02')
  })

  it('주말·공휴일 보정을 마친 날짜로 판단한다', () => {
    // 폐업일 +1일 = 02-13(토) → forward → 02-15(월)
    const weekend = [group('tax', [item('sat', 'tax', 1)])]
    const [entry] = findThisWeekItems(weekend, {}, notLeased, getHolidays(), TODAY)
    expect(entry.deadline).toEqual({ date: '2027-02-15', originalDate: '2027-02-13', adjusted: true })
    expect(entry.daysLeft).toBe(5)
  })

  it('기준일이 없는 규칙(임차 아님 + 임대 만료일 기준)은 어느 쪽에도 넣지 않는다', () => {
    const all = [
      ...findThisWeekItems(groups, progress, notLeased, noHolidays, TODAY),
      ...findOverdueItems(groups, progress, notLeased, noHolidays, TODAY),
    ]
    expect(all.some((e) => e.item.id === 'decide.lease')).toBe(false)
  })
})

describe('실제 로드맵 데이터', () => {
  it('예시 진단으로 폐업 예정일 일주일 전이면 이번 주 할 일이 있고 마감 지남도 계산된다', () => {
    const roadmap = buildRoadmap(diagnosis, ROADMAP_ITEMS)
    const thisWeek = findThisWeekItems(roadmap, {}, diagnosis, getHolidays(), '2027-02-05')
    const overdue = findOverdueItems(roadmap, {}, diagnosis, getHolidays(), '2027-02-05')
    expect(thisWeek.length).toBeGreaterThan(0)
    expect(overdue.length).toBeGreaterThan(0)
    expect(thisWeek.every((e) => e.daysLeft >= 0 && e.daysLeft <= 7)).toBe(true)
    expect(overdue.every((e) => e.daysLeft < 0)).toBe(true)
  })
})

describe('폐업일 변경', () => {
  const groups = [
    group('decide', [
      item('already', 'decide', -30), // 2/12 기준 1/13 → 이미 지남
      item('soon', 'decide', -5), // 2/12 기준 2/7 → 지남 (오늘 2/10)
      item('future', 'decide', 0), // 폐업일 당일
      item('done', 'decide', -1),
    ]),
  ]
  const progress = progressOf({ 'decide.done': 'done' })
  const before = { ...diagnosis, closureDate: '2027-03-31' } // 3/1, 3/26, 3/31 → 모두 마감 전 / already만 3/1
  const after = { ...diagnosis, closureDate: '2027-02-12' }

  it('폐업일이 바뀌면 같은 항목의 마감일도 다시 계산된다', () => {
    const at = (d: typeof diagnosis) =>
      findThisWeekItems(groups, {}, d, noHolidays, '2027-02-10')
        .concat(findOverdueItems(groups, {}, d, noHolidays, '2027-02-10'))
        .find((e) => e.item.id === 'decide.future')?.deadline.date
    expect(at(after)).toBe('2027-02-12')
    expect(at({ ...diagnosis, closureDate: '2027-02-15' })).toBe('2027-02-15')
  })

  it('바꾸기 전에는 마감 전이었는데 바꾼 뒤 지난 항목만 돌려준다', () => {
    const earlier = { ...diagnosis, closureDate: '2027-02-20' } // already 1/21 → 이미 지남, soon 2/15 → 마감 전
    const result = findNewlyOverdue(groups, progress, earlier, after, noHolidays, TODAY)
    expect(result.map((e) => e.item.id)).toEqual(['decide.soon']) // already는 원래부터 지남, done은 완료
  })

  it('늦추면 새로 지난 항목이 없다', () => {
    expect(findNewlyOverdue(groups, progress, after, before, noHolidays, TODAY)).toEqual([])
  })
})

describe('마감 지남의 무게', () => {
  const closure = (offset: number, recommended?: boolean): DeadlineRule => ({
    base: 'closureDate',
    kind: 'offsetDays',
    value: offset,
    shift: 'forward',
    ...(recommended && { recommended }),
  })

  it('권장 시점은 recommended, 그 밖의 기한은 required', () => {
    expect(overdueLevel(item('a', 'decide', undefined, closure(-10, true)))).toBe('recommended')
    expect(overdueLevel(item('b', 'decide', undefined, closure(-10)))).toBe('required')
  })

  it('실제 데이터: 사업자 폐업신고는 필수, 자금 정리는 권장', () => {
    const byId = new Map(ROADMAP_ITEMS.map((i) => [i.id, i]))
    expect(overdueLevel(byId.get('report.business-closure')!)).toBe('required')
    expect(overdueLevel(byId.get('decide.check-finances')!)).toBe('recommended')
  })

  it('마감 지난 항목을 무게별로 센다', () => {
    const groups = [
      group('decide', [
        item('req', 'decide', undefined, closure(-10)),
        item('rec1', 'decide', undefined, closure(-5, true)),
        item('rec2', 'decide', undefined, closure(-20, true)),
        item('future', 'decide', undefined, closure(5, true)),
      ]),
    ]
    const overdue = findOverdueItems(groups, {}, diagnosis, noHolidays, TODAY)
    expect(countOverdueByLevel(overdue)).toEqual({ required: 1, recommended: 2 })
    expect(countOverdueByLevel([])).toEqual({ required: 0, recommended: 0 })
  })
})
