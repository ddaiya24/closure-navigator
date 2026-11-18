import { describe, expect, it } from 'vitest'
import { createMockDiagnosis } from '@/lib/shared/diagnosis/mockDiagnosis'
import { ROADMAP_ITEMS } from '../data/items'
import type { RoadmapItem } from '../data/types'
import { buildRoadmap } from '../logic/buildRoadmap'
import { checkDependencies } from '../logic/dependencies'
import { setItemStatus, type ItemStatus, type RoadmapProgress } from '../logic/progress'

const mock = createMockDiagnosis('2026-11-12')
const roadmap = buildRoadmap(mock, ROADMAP_ITEMS).flatMap((group) => group.items)

/** { 항목ID: 상태 } → 진행 상태 */
function progressOf(statuses: Record<string, ItemStatus>): RoadmapProgress {
  return Object.fromEntries(
    Object.entries(statuses).map(([id, status]) => [id, { status, updatedAt: '2026-11-12', checked: [] }]),
  )
}

const SUPPORT_WARNING = '철거 전에 지원 신청을 하지 않으면 철거비 지원을 받을 수 없어요.'

describe('checkDependencies', () => {
  it('선행 항목이 끝나지 않았으면 ok: false와 항목의 경고 문구를 돌려준다', () => {
    const result = checkDependencies('demolition.proceed', {}, roadmap)
    expect(result.ok).toBe(false)
    expect(result.blockers.map((b) => b.id)).toEqual(['demolition.contract', 'demolition.apply-support'])
    expect(result.message).toBe(SUPPORT_WARNING)
  })

  it('끝나지 않은 선행 항목만 blockers에 남는다', () => {
    const progress = progressOf({ 'demolition.contract': 'done', 'demolition.apply-support': 'doing' })
    const result = checkDependencies('demolition.proceed', progress, roadmap)
    expect(result.blockers.map((b) => b.id)).toEqual(['demolition.apply-support'])
  })

  it('선행 항목이 모두 done이나 skipped면 ok: true이고 문구가 없다', () => {
    const progress = progressOf({ 'demolition.contract': 'done', 'demolition.apply-support': 'skipped' })
    expect(checkDependencies('demolition.proceed', progress, roadmap)).toEqual({ ok: true, blockers: [] })
  })

  it('선행 항목이 없는 항목은 ok: true', () => {
    expect(checkDependencies('decide.check-finances', {}, roadmap).ok).toBe(true)
  })

  it('조건 때문에 로드맵에 없는 선행 항목은 막지 않는다', () => {
    // 임차 중이 아니면 '점포 양도 시도하기'가 로드맵에 없다
    const notLeased = buildRoadmap({ ...mock, isLeased: false }, ROADMAP_ITEMS).flatMap((g) => g.items)
    const progress = progressOf({ 'demolition.apply-support': 'done' })
    expect(checkDependencies('demolition.contract', progress, notLeased).ok).toBe(true)
  })

  it('buildRoadmap을 거치지 않은 목록에서도 로드맵에 없는 선행 항목은 무시한다', () => {
    const withoutTransfer = ROADMAP_ITEMS.filter((item) => item.id !== 'lease.transfer-store')
    const progress = progressOf({ 'demolition.apply-support': 'done' })
    expect(checkDependencies('demolition.contract', progress, withoutTransfer).ok).toBe(true)
  })

  it('로드맵에 없는 항목을 검사하면 ok: true', () => {
    expect(checkDependencies('nowhere.missing', {}, roadmap)).toEqual({ ok: true, blockers: [] })
  })

  it('항목에 경고 문구가 없으면 선행 항목 이름으로 문구를 만든다', () => {
    const items: RoadmapItem[] = [
      { ...roadmap[0], id: 'decide.first', title: '첫 번째 일', dependsOn: undefined },
      { ...roadmap[0], id: 'decide.second', title: '두 번째 일', dependsOn: ['decide.first'], dependencyWarning: undefined },
    ]
    expect(checkDependencies('decide.second', {}, items).message).toBe('먼저 끝내야 할 항목이 있어요: 첫 번째 일')
  })

  it('진행 상태를 바꾸지 않는다', () => {
    const progress = progressOf({ 'demolition.contract': 'todo' })
    const snapshot = JSON.stringify(progress)
    checkDependencies('demolition.proceed', progress, roadmap)
    expect(JSON.stringify(progress)).toBe(snapshot)
  })
})

describe('경고일 뿐 차단이 아니다', () => {
  it('선행 항목이 남아 있어도 사용자가 확인하면 완료 처리할 수 있다', () => {
    const before: RoadmapProgress = {}
    expect(checkDependencies('demolition.proceed', before, roadmap).ok).toBe(false)

    // 화면에서 경고를 보여주고, 사용자가 "그래도 완료"를 누른 경우
    const after = setItemStatus(before, 'demolition.proceed', 'done', '2026-11-12')
    expect(after['demolition.proceed']?.status).toBe('done')
    expect(before).toEqual({}) // 원래 진행 상태는 그대로
  })
})
