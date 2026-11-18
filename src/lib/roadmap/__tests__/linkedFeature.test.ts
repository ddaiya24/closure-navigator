import { describe, expect, it } from 'vitest'
import { ROUTES } from '@/lib/shared/routes'
import { ROADMAP_ITEMS } from '../data/items'
import { getLinkedFeatureTarget } from '../logic/linkedFeature'

describe('getLinkedFeatureTarget', () => {
  it('주소는 routes.ts 값을 그대로 쓴다', () => {
    expect(getLinkedFeatureTarget('simulator').path).toBe(ROUTES.simulator)
    expect(getLinkedFeatureTarget('taxGuide').path).toBe(ROUTES.taxGuide)
    expect(getLinkedFeatureTarget('disposal').path).toBe(ROUTES.disposal)
    expect(getLinkedFeatureTarget('supportMatching').path).toBe(ROUTES.supportMatching)
  })

  it('받침에 맞게 "로/으로 이동" 문구를 만든다', () => {
    expect(getLinkedFeatureTarget('simulator').buttonLabel).toBe('재무·세금 시뮬레이터로 이동')
    expect(getLinkedFeatureTarget('taxGuide').buttonLabel).toBe('세금 신고 가이드로 이동')
    expect(getLinkedFeatureTarget('disposal').buttonLabel).toBe('처분 물품 정리로 이동')
    expect(getLinkedFeatureTarget('supportMatching').buttonLabel).toBe('지원제도 매칭으로 이동')
  })

  it('데이터에 쓰인 모든 linkedFeature에 이름이 있다', () => {
    for (const item of ROADMAP_ITEMS) {
      if (item.linkedFeature) expect(getLinkedFeatureTarget(item.linkedFeature).name, item.id).toBeTruthy()
    }
  })
})
