import { describe, expect, it, vi } from 'vitest'
import { attachRelatedLinks, buildDefaultRoadmap, type RoadmapStageGroup } from '@/lib/roadmap'
import type { Diagnosis } from '@/lib/shared/diagnosis'
import { createMockDiagnosis } from '@/lib/shared/diagnosis/mockDiagnosis'
import { SUPPORT_PROGRAMS } from '../data/programs'
import type { SupportProgram } from '../data/types'
import { matchAll } from '../logic/match'
import { PROGRAM_ROADMAP_ITEM, supportDetailUrl, toRoadmapItems } from '../logic/toRoadmapItems'

const TODAY = '2026-11-18'
const diagnosis = (patch: Partial<Diagnosis> = {}): Diagnosis => ({ ...createMockDiagnosis(TODAY), ...patch })

/** 로드맵 기본 항목과 겹치지 않는 시험용 철거비 제도 (철거 업체 계약 전에 신청) */
const demolitionSubsidy: SupportProgram = {
  id: 'demolition-subsidy',
  name: '시험용 철거비 지원',
  provider: '시험 기관',
  category: 'closure',
  rules: [{ id: 'leased', field: 'isLeased', op: 'eq', value: true, label: '임차 사업장' }],
  unmappedConditions: [],
  benefit: { summary: '철거비 지원', maxAmount: 1_000_000, perPyeong: null },
  timing: { stageId: 'decide', title: '철거비 지원 신청하기', mustBeforeItemIds: ['demolition.contract'] },
  apply: { where: '시험 누리집', url: 'https://example.com', steps: ['온라인 신청', '심사'], documents: ['신분증'] },
  basis: { asOf: TODAY, sourceUrl: 'https://example.com', sourceTitle: '시험 공고' },
  origin: 'manual',
}

/** 매칭 → 로드맵 연결 → 로드맵 계산까지 (로드맵 공개 API만 사용) */
function roadmapWith(d: Diagnosis, programs: readonly SupportProgram[]) {
  const links = toRoadmapItems(matchAll(programs, d, {}, TODAY), programs)
  const groups = attachRelatedLinks(buildDefaultRoadmap(d, links.extraItems), links.relatedLinks)
  return { links, groups }
}

const item = (groups: RoadmapStageGroup[], id: string) => groups.flatMap((g) => g.items).find((i) => i.id === id)

describe('toRoadmapItems: 새 할 일 (기본 항목과 겹치지 않는 제도)', () => {
  it('철거비 지원 대상이면 decide 단계에 신청 항목이 생기고, 철거 업체 계약이 이 항목을 기다린다 (순서 경고)', () => {
    const { groups } = roadmapWith(diagnosis({ isLeased: true }), [demolitionSubsidy])
    const decide = groups.find((g) => g.stage.id === 'decide')!
    const added = decide.items.find((i) => i.id === 'decide.support-demolition-subsidy')
    expect(added).toMatchObject({ title: '철거비 지원 신청하기', source: 'supportMatching' })
    expect(added?.detail.links[0]).toEqual({ label: '지원제도 상세 보기', url: '/support#sp-demolition-subsidy' })
    expect(added?.detail.checklist).toEqual(['신분증'])
    expect(item(groups, 'demolition.contract')?.dependsOn).toContain('decide.support-demolition-subsidy')
  })

  it('대상이 아니면 항목도 순서 경고(의존 관계)도 없다', () => {
    const owned = diagnosis({ isLeased: false, storeType: 'store' }) // 자가 점포: 철거 단계는 그대로 있다
    const { groups, links } = roadmapWith(owned, [demolitionSubsidy])
    expect(links.extraItems).toEqual([])
    expect(item(groups, 'decide.support-demolition-subsidy')).toBeUndefined()
    expect(item(groups, 'demolition.contract')).toBeDefined()
    expect(item(groups, 'demolition.contract')?.dependsOn).not.toContain('decide.support-demolition-subsidy')
  })

  it("'확인 필요'인 제도는 제목 앞에 (확인 필요)", () => {
    const needsCheck = { ...demolitionSubsidy, unmappedConditions: ['국세 체납이 없을 것'] }
    const { links } = roadmapWith(diagnosis({ isLeased: true }), [needsCheck])
    expect(links.extraItems[0].title).toBe('(확인 필요) 철거비 지원 신청하기')
  })

  it('실제 데이터: 폐업 예정자에게 전직장려수당은 after 단계에 (확인 필요) 할 일로 들어간다', () => {
    const { groups } = roadmapWith(diagnosis(), SUPPORT_PROGRAMS)
    const added = item(groups, 'after.support-hope-return-reemployment-allowance')
    expect(added?.title).toBe('(확인 필요) 전직장려수당 신청하기')
    expect(added?.stageId).toBe('after')
  })
})

describe('toRoadmapItems: 기본 항목과 겹치는 제도 (상세 링크만)', () => {
  it('철거비·컨설팅·노란우산은 새 항목 없이 기본 항목에 상세 링크가 붙는다', () => {
    const { groups, links } = roadmapWith(diagnosis(), SUPPORT_PROGRAMS)
    expect(links.extraItems.map((i) => i.id)).not.toContain('decide.support-hope-return-demolition')
    expect(item(groups, 'demolition.apply-support')?.detail.links).toContainEqual({
      label: '(확인 필요) 희망리턴패키지 점포 철거비 자세히 보기',
      url: supportDetailUrl('hope-return-demolition'),
    })
    expect(item(groups, 'decide.consulting')?.detail.links.map((l) => l.url)).toContain('/support#sp-hope-return-consulting')
    expect(item(groups, 'after.yellow-umbrella')?.detail.links.map((l) => l.url)).toContain('/support#sp-yellow-umbrella-closure')
  })

  it("'해당 없음' 제도는 링크도 붙지 않는다 (노란우산 미가입)", () => {
    const { links } = roadmapWith(diagnosis({ enrollmentAnswers: { yellowUmbrella: 'no' } }), SUPPORT_PROGRAMS)
    expect(links.relatedLinks['after.yellow-umbrella']).toBeUndefined()
  })

  it("'지원제도 신청하기'에는 매칭 결과 화면 링크와 개수가 붙는다", () => {
    const { links } = roadmapWith(diagnosis(), SUPPORT_PROGRAMS)
    const groups = matchAll(SUPPORT_PROGRAMS, diagnosis(), {}, TODAY)
    expect(links.relatedLinks['decide.apply-support']).toEqual([
      { label: `내 상황에 맞는 지원제도 ${groups.eligible.length + groups.check.length}개 보기`, url: '/support' },
    ])
  })

  it('겹치는 제도 표의 제도 id와 기본 항목 ID가 실제로 있다', () => {
    const programIds = new Set(SUPPORT_PROGRAMS.map((p) => p.id))
    const roadmapIds = new Set(buildDefaultRoadmap(diagnosis({ enrolledPrograms: { yellowUmbrella: true, selfEmployedInsurance: true } })).flatMap((g) => g.items.map((i) => i.id as string)))
    for (const [programId, itemId] of Object.entries(PROGRAM_ROADMAP_ITEM)) {
      expect(programIds, programId).toContain(programId)
      expect(roadmapIds, itemId).toContain(itemId)
    }
  })

  it('로드맵 계산 중 경고(없는 ID 등)가 나지 않는다', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    roadmapWith(diagnosis(), SUPPORT_PROGRAMS)
    roadmapWith(diagnosis({ isLeased: true }), [demolitionSubsidy])
    expect(warn).not.toHaveBeenCalled()
    warn.mockRestore()
  })
})
