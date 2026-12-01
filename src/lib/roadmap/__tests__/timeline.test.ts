import { describe, expect, it } from 'vitest'
import type { RoadmapItem } from '../data/types'
import { formatDotDate } from '../logic/format'
import type { ItemStatus, RoadmapProgress } from '../logic/progress'
import { buildTimeline } from '../logic/timeline'

const TODAY = '2026-11-30'

const item = (id: RoadmapItem['id'], recommended = false): RoadmapItem => ({
  id,
  stageId: id.split('.')[0] as RoadmapItem['stageId'],
  title: id,
  summary: id,
  deadlineRule: { base: 'closureDate', kind: 'offsetDays', value: 0, shift: 'forward', recommended },
  detail: { howTo: '-', where: '-', links: [], checklist: [], caution: '-' },
  source: 'roadmap',
})

const progressOf = (statuses: Record<string, ItemStatus>): RoadmapProgress =>
  Object.fromEntries(Object.entries(statuses).map(([id, status]) => [id, { status, updatedAt: TODAY, checked: [] }]))

const items = [item('staff.dismissal-notice'), item('demolition.proceed', true), item('tax.vat-final'), item('tax.income-tax')]
const deadlines = new Map([
  ['staff.dismissal-notice', { deadline: { date: '2027-01-29' } }],
  ['demolition.proceed', { deadline: { date: '2027-02-19' } }],
  ['tax.vat-final', { deadline: { date: '2027-03-25' } }],
  ['tax.income-tax', { deadline: { date: '2028-05-31' } }],
])

describe('주요 일정 타임라인', () => {
  it('오늘 · 주요 할 일 · 폐업일을 날짜 순으로', () => {
    const points = buildTimeline(items, deadlines, progressOf({}), '2027-02-28', TODAY)
    expect(points.map((p) => p.label)).toEqual(['오늘', '해고 예고', '철거 진행', '폐업일', '부가세 신고', '종합소득세'])
  })

  it('꼭 지켜야 하는 기한만 required (권장 시점은 아님)', () => {
    const points = buildTimeline(items, deadlines, progressOf({}), '2027-02-28', TODAY)
    expect(points.filter((p) => p.required).map((p) => p.label)).toEqual(['해고 예고', '부가세 신고', '종합소득세'])
  })

  it('로드맵에 없는 항목(진단에 따라 숨김)과 해당 없음은 뺀다', () => {
    const points = buildTimeline(items.slice(1), deadlines, progressOf({ 'tax.vat-final': 'skipped' }), '2027-02-28', TODAY)
    expect(points.map((p) => p.label)).toEqual(['오늘', '철거 진행', '폐업일', '종합소득세'])
  })

  it('완료 · 지남 · 앞으로를 구분한다', () => {
    const past = new Map([...deadlines, ['staff.dismissal-notice', { deadline: { date: '2026-11-20' } }]])
    const points = buildTimeline(items, past, progressOf({ 'tax.vat-final': 'done' }), '2027-02-28', TODAY)
    const state = Object.fromEntries(points.map((p) => [p.label, p.state]))
    expect(state['해고 예고']).toBe('overdue')
    expect(state['부가세 신고']).toBe('done')
    expect(state['철거 진행']).toBe('upcoming')
    // 지난 일정은 오늘보다 앞에 온다
    expect(points[0].label).toBe('해고 예고')
  })

  it('같은 날이면 오늘이 먼저', () => {
    const sameDay = new Map([['tax.vat-final', { deadline: { date: TODAY } }]])
    const points = buildTimeline([item('tax.vat-final')], sameDay, progressOf({}), '2027-02-28', TODAY)
    expect(points.map((p) => p.label)).toEqual(['오늘', '부가세 신고', '폐업일'])
  })

  it('타임라인 날짜는 올해면 월.일, 아니면 연.월.일', () => {
    expect(formatDotDate('2026-12-14', TODAY)).toBe('12.14')
    expect(formatDotDate('2028-05-31', TODAY)).toBe('2028.5.31')
  })
})
