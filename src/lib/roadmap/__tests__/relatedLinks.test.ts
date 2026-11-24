import { describe, expect, it } from 'vitest'
import { createMockDiagnosis } from '@/lib/shared/diagnosis/mockDiagnosis'
import { ROADMAP_ITEMS } from '../data/items'
import { buildRoadmap } from '../logic/buildRoadmap'
import { attachRelatedLinks, isInternalUrl } from '../logic/relatedLinks'

const groups = buildRoadmap(createMockDiagnosis('2026-11-18'), ROADMAP_ITEMS)
const linksOf = (g: typeof groups, id: string) => g.flatMap((x) => x.items).find((i) => i.id === id)?.detail.links ?? []

describe('attachRelatedLinks', () => {
  it('항목 상세 링크 뒤에 덧붙이고, 입력은 바꾸지 않는다', () => {
    const before = linksOf(groups, 'demolition.apply-support')
    const link = { label: '희망리턴패키지 점포 철거비 자세히 보기', url: '/support#sp-hope-return-demolition' }
    const next = attachRelatedLinks(groups, { 'demolition.apply-support': [link] })
    expect(linksOf(next, 'demolition.apply-support')).toEqual([...before, link])
    expect(linksOf(groups, 'demolition.apply-support')).toEqual(before)
  })

  it('같은 주소는 한 번만, 로드맵에 없는 항목 ID는 무시한다', () => {
    const link = { label: 'a', url: '/support#x' }
    const next = attachRelatedLinks(groups, { 'decide.consulting': [link, link], 'decide.no-such-item': [link] })
    expect(linksOf(next, 'decide.consulting').filter((l) => l.url === '/support#x')).toHaveLength(1)
    expect(next.flatMap((g) => g.items).length).toBe(groups.flatMap((g) => g.items).length)
  })

  it('링크가 없으면 같은 항목 객체를 그대로 쓴다', () => {
    const next = attachRelatedLinks(groups, {})
    expect(next[0].items[0]).toBe(groups[0].items[0])
  })
})

describe('isInternalUrl', () => {
  it("'/'로 시작하면 앱 안의 주소, '//'나 https는 외부", () => {
    expect(isInternalUrl('/support#sp-x')).toBe(true)
    expect(isInternalUrl('//evil.example')).toBe(false)
    expect(isInternalUrl('https://hope.sbiz.or.kr')).toBe(false)
  })
})
