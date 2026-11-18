import type { ItemLink } from '../data/types'
import type { RoadmapStageGroup } from './buildRoadmap'

/**
 * 다른 기능이 로드맵 항목 상세에 덧붙이는 링크 (항목 ID → 링크 목록).
 * 예: 지원제도 매칭이 '철거비 지원 신청하기'에 해당 지원제도 상세 링크를 붙인다.
 * url이 '/'로 시작하면 앱 안의 주소로 보고 같은 탭에서 연다.
 */
export type RelatedLinks = Readonly<Record<string, readonly ItemLink[]>>

/**
 * 로드맵 항목 상세의 링크(detail.links) 뒤에 관련 링크를 덧붙인다 (순수 함수, 입력은 바꾸지 않는다).
 * - 로드맵에 없는 항목 ID는 무시한다
 * - 이미 같은 주소의 링크가 있으면 덧붙이지 않는다
 */
export function attachRelatedLinks(groups: readonly RoadmapStageGroup[], relatedLinks: RelatedLinks): RoadmapStageGroup[] {
  return groups.map((group) => ({
    ...group,
    items: group.items.map((item) => {
      const extra = relatedLinks[item.id]
      if (!extra || extra.length === 0) return item
      const urls = new Set(item.detail.links.map((link) => link.url))
      const added = extra.filter((link) => !urls.has(link.url) && urls.add(link.url))
      return added.length === 0 ? item : { ...item, detail: { ...item.detail, links: [...item.detail.links, ...added] } }
    }),
  }))
}

/** 앱 안의 주소인지 ('/'로 시작하고 '//'가 아님) */
export function isInternalUrl(url: string): boolean {
  return url.startsWith('/') && !url.startsWith('//')
}
