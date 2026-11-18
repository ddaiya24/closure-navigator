import { describe, expect, it } from 'vitest'
import { ROADMAP_ITEM_IDS } from '@/lib/roadmap'
import { SUPPORT_PROGRAMS } from '../data/programs'
import { ALLOWED_FIELDS } from '../data/types'

const DATE = /^\d{4}-\d{2}-\d{2}$/
const roadmapIds = new Set<string>(ROADMAP_ITEM_IDS)
// 로드맵 단계 ID는 항목 ID의 앞부분('단계ID.이름')에서 얻는다
const roadmapStageIds = new Set(ROADMAP_ITEM_IDS.map((id) => id.split('.')[0]))

describe('주요 지원제도 데이터', () => {
  it('제도 id가 겹치지 않는다', () => {
    const ids = SUPPORT_PROGRAMS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it.each(SUPPORT_PROGRAMS)('$id: 조건 필드는 허용 목록 안에 있고, 조건 id는 제도 안에서 겹치지 않는다', (program) => {
    for (const rule of program.rules) expect(ALLOWED_FIELDS, rule.id).toContain(rule.field)
    const ruleIds = program.rules.map((r) => r.id)
    expect(new Set(ruleIds).size).toBe(ruleIds.length)
  })

  it.each(SUPPORT_PROGRAMS)('$id: 로드맵 단계와 먼저 해야 할 항목이 실제로 있다', (program) => {
    expect(roadmapStageIds).toContain(program.timing.stageId)
    for (const id of program.timing.mustBeforeItemIds ?? []) expect(roadmapIds, id).toContain(id)
  })

  it.each(SUPPORT_PROGRAMS)('$id: 근거(basis)와 신청처가 비어 있지 않다', (program) => {
    expect(program.basis.asOf).toMatch(DATE)
    expect(program.basis.sourceUrl).toMatch(/^https:\/\/\S+$/)
    expect(program.basis.sourceTitle.trim()).not.toBe('')
    expect(program.apply.url).toMatch(/^https:\/\/\S+$/)
    expect(program.apply.where.trim()).not.toBe('')
  })

  it.each(SUPPORT_PROGRAMS)('$id: 모집 기간이 있으면 날짜 형식이고 시작일이 종료일보다 늦지 않다', (program) => {
    if (!program.recruitPeriod) return
    expect(program.recruitPeriod.start).toMatch(DATE)
    expect(program.recruitPeriod.end).toMatch(DATE)
    expect(program.recruitPeriod.start <= program.recruitPeriod.end).toBe(true)
  })

  it('점포 철거비는 철거 업체 계약·철거 진행보다 먼저 신청해야 한다', () => {
    const demolition = SUPPORT_PROGRAMS.find((p) => p.id === 'hope-return-demolition')
    expect(demolition?.timing.stageId).toBe('decide')
    expect(demolition?.timing.mustBeforeItemIds).toEqual(['demolition.contract', 'demolition.proceed'])
  })

  it('확인되지 않은 값이 남은 제도는 검토 필요로 표시돼 있다', () => {
    for (const p of SUPPORT_PROGRAMS) {
      const hasUnknown = p.rules.length === 0 || p.apply.documents.length === 0 || p.benefit.maxAmount === null
      if (hasUnknown) expect(p.needsReview, p.id).toBe(true)
    }
  })
})
