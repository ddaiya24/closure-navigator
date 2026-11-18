import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Diagnosis } from '@/lib/shared/diagnosis'
import { createMockDiagnosis } from '@/lib/shared/diagnosis/mockDiagnosis'
import { ROADMAP_ITEMS } from '../data/items'
import type { RoadmapItem } from '../data/types'
import { buildRoadmap } from '../logic/buildRoadmap'

const mock = createMockDiagnosis('2026-11-12')

function ids(d: Diagnosis, extra: RoadmapItem[] = []) {
  return buildRoadmap(d, ROADMAP_ITEMS, extra).flatMap((g) => g.items.map((i) => i.id as string))
}

function stageIds(d: Diagnosis, extra: RoadmapItem[] = []) {
  return buildRoadmap(d, ROADMAP_ITEMS, extra).map((g) => g.stage.id)
}

/** 테스트용 추가 항목 */
function extraItem(overrides: Partial<RoadmapItem> & Pick<RoadmapItem, 'id' | 'stageId'>): RoadmapItem {
  return {
    title: '테스트 지원사업 신청',
    summary: '테스트용 항목',
    detail: { howTo: '신청', where: '누리집', links: [], checklist: [], caution: '없음' },
    source: 'supportMatching',
    ...overrides,
  }
}

let warn: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  warn.mockRestore()
})

describe('조건 필터링', () => {
  it('직원이 0명이면 직원 단계와 원천세 신고가 없다', () => {
    const result = ids({ ...mock, employeeCount: 0, hasEmployees: false })
    expect(stageIds({ ...mock, employeeCount: 0, hasEmployees: false })).not.toContain('staff')
    expect(result).not.toContain('staff.withholding')
    expect(result.some((id) => id.startsWith('staff.'))).toBe(false)
  })

  it('허가·신고 업종이 아니면 구청 영업 폐업신고가 없다', () => {
    expect(ids({ ...mock, isLicensedIndustry: false })).not.toContain('report.license-closure')
    expect(ids(mock)).toContain('report.license-closure')
  })

  it('임차 중이 아니면 임대차 항목이 빠진다', () => {
    const notLeased = { ...mock, isLeased: false }
    expect(stageIds(notLeased)).not.toContain('lease')
    expect(ids(notLeased)).not.toContain('demolition.landlord-check')
  })

  it('숨겨진 항목에 대한 의존은 없는 것으로 본다', () => {
    const notLeased = { ...mock, isLeased: false }
    const contract = buildRoadmap(notLeased, ROADMAP_ITEMS)
      .flatMap((g) => g.items)
      .find((i) => i.id === 'demolition.contract')
    expect(contract?.dependsOn).toEqual(['demolition.apply-support'])
    expect(warn).not.toHaveBeenCalled()
  })

  it('단계 순서대로 묶는다', () => {
    const orders = buildRoadmap(mock, ROADMAP_ITEMS).map((g) => g.stage.order)
    expect(orders).toEqual([...orders].sort((a, b) => a - b))
  })
})

describe('mockDiagnosis 로드맵', () => {
  it('항목 수가 합리적인 범위다 (35~50개, 9단계 모두 포함)', () => {
    const result = buildRoadmap(mock, ROADMAP_ITEMS)
    const count = result.reduce((sum, g) => sum + g.items.length, 0)
    expect(count).toBeGreaterThanOrEqual(35)
    expect(count).toBeLessThanOrEqual(50)
    expect(result).toHaveLength(9)
  })

  it('입력 데이터를 바꾸지 않는다', () => {
    const before = JSON.stringify(ROADMAP_ITEMS)
    buildRoadmap({ ...mock, isLeased: false, employeeCount: 0, hasEmployees: false }, ROADMAP_ITEMS)
    expect(JSON.stringify(ROADMAP_ITEMS)).toBe(before)
  })
})

describe('extraItems', () => {
  it('지정한 단계의 기본 항목 뒤에 들어간다', () => {
    const extra = extraItem({ id: 'decide.test-subsidy', stageId: 'decide' })
    const decide = buildRoadmap(mock, ROADMAP_ITEMS, [extra]).find((g) => g.stage.id === 'decide')!
    expect(decide.items.at(-1)?.id).toBe('decide.test-subsidy')
  })

  it('기본 항목처럼 조건으로 걸러진다', () => {
    const extra = extraItem({ id: 'after.test-subsidy', stageId: 'after', condition: (d) => d.employeeCount > 10 })
    expect(ids(mock, [extra])).not.toContain('after.test-subsidy')
  })

  it('항목이 없던 단계도 extraItems로 생긴다', () => {
    const noStaff = { ...mock, employeeCount: 0, hasEmployees: false }
    const extra = extraItem({ id: 'staff.test-subsidy', stageId: 'staff' })
    expect(stageIds(noStaff, [extra])).toContain('staff')
  })

  it('ID가 겹치면 기본 항목을 쓰고 경고한다', () => {
    const extra = extraItem({ id: 'decide.apply-support', stageId: 'decide', title: '덮어쓰기 시도' })
    const items = buildRoadmap(mock, ROADMAP_ITEMS, [extra]).flatMap((g) => g.items)
    const matches = items.filter((i) => i.id === 'decide.apply-support')
    expect(matches).toHaveLength(1)
    expect(matches[0].title).toBe('지원제도 신청하기')
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('decide.apply-support'))
  })

  it('존재하지 않는 ID에 의존하면 경고하고 그 의존을 뺀다', () => {
    const extra = extraItem({
      id: 'decide.test-subsidy',
      stageId: 'decide',
      dependsOn: ['decide.apply-support', 'nowhere.missing'],
      dependencyWarning: '먼저 하세요',
    })
    const item = buildRoadmap(mock, ROADMAP_ITEMS, [extra])
      .flatMap((g) => g.items)
      .find((i) => i.id === 'decide.test-subsidy')
    expect(item?.dependsOn).toEqual(['decide.apply-support'])
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('nowhere.missing'))
  })

  it('의존이 모두 빠지면 경고 문구도 뺀다', () => {
    const extra = extraItem({
      id: 'decide.test-subsidy',
      stageId: 'decide',
      dependsOn: ['nowhere.missing'],
      dependencyWarning: '먼저 하세요',
    })
    const item = buildRoadmap(mock, ROADMAP_ITEMS, [extra])
      .flatMap((g) => g.items)
      .find((i) => i.id === 'decide.test-subsidy')
    expect(item?.dependsOn).toBeUndefined()
    expect(item?.dependencyWarning).toBeUndefined()
  })

  it('순환 의존을 끊고 경고한다', () => {
    const a = extraItem({ id: 'decide.test-a', stageId: 'decide', dependsOn: ['decide.test-b'] })
    const b = extraItem({ id: 'decide.test-b', stageId: 'decide', dependsOn: ['decide.test-a'] })
    const items = buildRoadmap(mock, ROADMAP_ITEMS, [a, b]).flatMap((g) => g.items)
    const deps = items.filter((i) => i.id.startsWith('decide.test-')).flatMap((i) => i.dependsOn ?? [])
    expect(deps).toHaveLength(1)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('순환'))
  })

  it('알 수 없는 단계의 항목은 경고하고 뺀다', () => {
    const extra = extraItem({ id: 'decide.test-x', stageId: 'unknown' as never })
    expect(ids(mock, [extra])).not.toContain('decide.test-x')
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('decide.test-x'))
  })
})
