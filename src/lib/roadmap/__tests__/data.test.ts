import { describe, expect, it } from 'vitest'
import { DEADLINE_RULES } from '@/lib/shared/deadline'
import { createMockDiagnosis } from '@/lib/shared/diagnosis/mockDiagnosis'
import { ROUTES } from '@/lib/shared/routes'
import { ROADMAP_ITEMS } from '../data/items'
import { STAGES } from '../data/stages'

const itemIds = new Set<string>(ROADMAP_ITEMS.map((item) => item.id))
const stageIds = new Set(STAGES.map((stage) => stage.id))
const byId = new Map(ROADMAP_ITEMS.map((item) => [item.id as string, item]))

describe('단계 데이터', () => {
  it('9단계이고 order가 1부터 9까지 겹치지 않는다', () => {
    expect(STAGES).toHaveLength(9)
    expect(STAGES.map((s) => s.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(stageIds.size).toBe(9)
  })
})

describe('항목 데이터', () => {
  it('항목은 40~50개다', () => {
    expect(ROADMAP_ITEMS.length).toBeGreaterThanOrEqual(40)
    expect(ROADMAP_ITEMS.length).toBeLessThanOrEqual(50)
  })

  it('ID가 겹치지 않는다', () => {
    expect(itemIds.size).toBe(ROADMAP_ITEMS.length)
  })

  it('모든 stageId가 유효하고, ID가 "단계ID."로 시작한다', () => {
    for (const item of ROADMAP_ITEMS) {
      expect(stageIds.has(item.stageId), item.id).toBe(true)
      expect(item.id.startsWith(`${item.stageId}.`), item.id).toBe(true)
    }
  })

  it('모든 단계에 항목이 하나 이상 있다', () => {
    for (const stage of STAGES) {
      expect(ROADMAP_ITEMS.some((item) => item.stageId === stage.id), stage.id).toBe(true)
    }
  })

  it('dependsOn은 존재하는 ID만 가리키고 자기 자신을 가리키지 않는다', () => {
    for (const item of ROADMAP_ITEMS) {
      for (const dep of item.dependsOn ?? []) {
        expect(itemIds.has(dep), `${item.id} → ${dep}`).toBe(true)
        expect(dep, item.id).not.toBe(item.id)
      }
    }
  })

  it('의존 관계에 순환이 없다', () => {
    const state = new Map<string, 'visiting' | 'done'>()
    const visit = (id: string, path: string[]) => {
      if (state.get(id) === 'done') return
      if (state.get(id) === 'visiting') throw new Error(`순환: ${[...path, id].join(' → ')}`)
      state.set(id, 'visiting')
      for (const dep of byId.get(id)?.dependsOn ?? []) visit(dep, [...path, id])
      state.set(id, 'done')
    }
    expect(() => ROADMAP_ITEMS.forEach((item) => visit(item.id, []))).not.toThrow()
  })

  it('linkedFeature는 routes.ts의 키와 일치한다', () => {
    for (const item of ROADMAP_ITEMS) {
      if (item.linkedFeature) expect(Object.keys(ROUTES), item.id).toContain(item.linkedFeature)
    }
  })

  it('필수 문구가 비어 있지 않고 링크는 https 주소다', () => {
    for (const item of ROADMAP_ITEMS) {
      expect(item.title.trim(), item.id).not.toBe('')
      expect(item.summary.trim(), item.id).not.toBe('')
      expect(item.detail.howTo.trim(), item.id).not.toBe('')
      expect(item.detail.where.trim(), item.id).not.toBe('')
      expect(item.detail.caution.trim(), item.id).not.toBe('')
      for (const link of item.detail.links) expect(link.url, item.id).toMatch(/^https:\/\//)
    }
  })

  it('필수 기한은 공용 DEADLINE_RULES를 그대로 쓴다 (세금 신고 가이드와 같은 날짜 보장)', () => {
    const shared = new Set<unknown>(Object.values(DEADLINE_RULES))
    for (const item of ROADMAP_ITEMS) {
      if (item.deadlineRule && !item.deadlineRule.recommended) expect(shared.has(item.deadlineRule), item.id).toBe(true)
    }
  })

  it('dependencyWarning이 있으면 dependsOn도 있다', () => {
    for (const item of ROADMAP_ITEMS) {
      if (item.dependencyWarning) expect(item.dependsOn?.length, item.id).toBeGreaterThan(0)
    }
  })
})

describe('핵심 항목 규칙', () => {
  const get = (id: string) => {
    const item = byId.get(id)
    if (!item) throw new Error(`항목 없음: ${id}`)
    return item
  }

  it('건물주 해지 통보는 진단의 해지 통보 기간을 읽는다', () => {
    expect(get('lease.notify-landlord').deadlineRule).toMatchObject({
      base: 'leaseEndDate',
      kind: 'offsetMonths',
      value: { fromDiagnosis: 'leaseNoticeMonths', sign: -1 },
    })
  })

  it('해고 예고는 퇴직일 30일 전, 휴일이면 앞당긴다', () => {
    expect(get('staff.dismissal-notice').deadlineRule).toMatchObject({ base: 'retireDate', value: -30, shift: 'backward' })
  })

  it('부가세와 종합소득세는 휴일이면 미룬다', () => {
    expect(get('tax.vat-final').deadlineRule).toMatchObject({ kind: 'nextMonthDay', value: 25, shift: 'forward' })
    expect(get('tax.income-tax').deadlineRule).toMatchObject({ kind: 'nextYearMay', value: 31, shift: 'forward' })
  })

  it('철거 계약과 철거 진행은 철거비 지원 신청에 의존한다', () => {
    expect(get('demolition.contract').dependsOn).toEqual(
      expect.arrayContaining(['demolition.apply-support', 'lease.transfer-store']),
    )
    expect(get('demolition.proceed').dependsOn).toContain('demolition.apply-support')
    expect(get('demolition.proceed').dependencyWarning).toBe('철거 전에 지원 신청을 하지 않으면 철거비 지원을 받을 수 없어요.')
  })

  it('진단 정보에 따라 직원·구청 신고 항목이 보이거나 숨겨진다', () => {
    const mock = createMockDiagnosis('2026-11-12')
    const noStaff = { ...mock, employeeCount: 0, hasEmployees: false, isLicensedIndustry: false }
    const staffNotice = get('staff.dismissal-notice').condition!
    const licenseClosure = get('report.license-closure').condition!
    expect(staffNotice(mock)).toBe(true)
    expect(staffNotice(noStaff)).toBe(false)
    expect(licenseClosure(mock)).toBe(true)
    expect(licenseClosure(noStaff)).toBe(false)
  })
})
