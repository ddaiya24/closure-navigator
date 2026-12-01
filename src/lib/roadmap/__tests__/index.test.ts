import { describe, expect, it, vi } from 'vitest'
import { createMockDiagnosis } from '@/lib/shared/diagnosis/mockDiagnosis'
import { ROADMAP_ITEMS } from '../data/items'
import * as roadmap from '..'
import type { RoadmapItem, RoadmapItemId } from '..'

describe('로드맵 공개 API (src/lib/roadmap/index.ts)', () => {
  it('다른 기능이 쓸 것만 내보낸다 (화면 RoadmapPage는 @/components/roadmap에서)', () => {
    expect(Object.keys(roadmap).sort()).toEqual(['ROADMAP_ITEM_IDS', 'STAGES', 'THIS_WEEK_DAYS', 'attachRelatedLinks', 'buildRoadmap', 'buildDefaultRoadmap', 'countOverdueByLevel', 'isInternalUrl', 'overdueLevel'].sort())
  })

  it('ROADMAP_ITEM_IDS는 기본 항목 데이터의 ID와 순서까지 같다', () => {
    expect([...roadmap.ROADMAP_ITEM_IDS]).toEqual(ROADMAP_ITEMS.map((item) => item.id))
  })

  it('RoadmapItemId 타입은 기본 항목 ID만 허용한다 (오타는 타입 검사에서 걸림)', () => {
    const ok: RoadmapItemId = 'tax.vat-final'
    // @ts-expect-error 존재하지 않는 ID
    const typo: RoadmapItemId = 'tax.vat-finall'
    expect([ok, typo]).toHaveLength(2)
  })

  it('buildDefaultRoadmap은 기본 항목에 extraItems를 더해 단계별로 묶는다', () => {
    const extra: RoadmapItem = {
      id: 'decide.hope-return',
      stageId: 'decide',
      title: '희망리턴패키지 신청',
      summary: '지원제도 매칭이 추가한 항목',
      dependsOn: ['decide.check-finances' satisfies RoadmapItemId],
      detail: { howTo: '-', where: '-', links: [], checklist: [], caution: '-' },
      source: 'supportMatching',
    }
    const groups = roadmap.buildDefaultRoadmap(createMockDiagnosis('2026-11-12'), [extra])
    const decide = groups.find((group) => group.stage.id === 'decide')
    expect(decide?.items.at(-1)?.id).toBe('decide.hope-return')
    expect(groups.flatMap((g) => g.items)).toHaveLength(47)
  })

  it('extraItems의 ID가 기본 항목과 겹치면 기본 항목을 쓴다', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const clash = { ...ROADMAP_ITEMS[0], title: '덮어쓰기 시도', source: 'supportMatching' as const }
    const items = roadmap.buildDefaultRoadmap(createMockDiagnosis('2026-11-12'), [clash]).flatMap((g) => g.items)
    expect(items.find((item) => item.id === clash.id)?.title).toBe(ROADMAP_ITEMS[0].title)
    warn.mockRestore()
  })
})
