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

  it('점포 철거비는 결정 단계에서 신청을 권장하지만, 철거보다 먼저 해야 하는 순서 제약은 없다 (기철거자 절차가 공고에 있음)', () => {
    const demolition = SUPPORT_PROGRAMS.find((p) => p.id === 'hope-return-demolition')
    expect(demolition?.timing.stageId).toBe('decide')
    expect(demolition?.timing.mustBeforeItemIds).toBeUndefined()
  })

  it.each(SUPPORT_PROGRAMS)('$id: 검토 완료(needsReview false)면 언론 보도 기준 값이 남아 있지 않다', (program) => {
    if (program.needsReview) return
    // 주석은 데이터에 남지 않으므로, 화면에 보이는 값에 '언론 보도' 표시가 없어야 한다
    expect(JSON.stringify(program)).not.toContain('언론 보도')
  })
})
