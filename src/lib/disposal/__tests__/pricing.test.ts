import { describe, expect, it } from 'vitest'
import type { PriceSample } from '../types'
import { estimatePrice, isOtherProduct, pickPopular, recommendPrice, trimmedMean } from '../logic/pricing'

function sample(price: number, popularity: number | null = null, title = '업소용 원목 4인 테이블'): PriceSample {
  return { title, price, url: `https://shop.example/${price}-${popularity}`, popularity }
}

const query = '업소용 4인 원목 테이블'

describe('recommendPrice', () => {
  it('200,000원·8점 → 144,000원', () => {
    expect(recommendPrice(200_000, 8)).toBe(144_000)
  })

  it('10점이면 기준가의 80%', () => {
    expect(recommendPrice(200_000, 10)).toBe(160_000)
    expect(recommendPrice(123_456, 10)).toBe(Math.round((123_456 * 0.8) / 1000) * 1000)
  })

  it('1,000원 단위로 반올림한다', () => {
    expect(recommendPrice(101_234, 8)).toBe(73_000) // 72,888.48
  })
})

describe('estimatePrice', () => {
  it('표본 5개 이상이면 웹 평균으로 계산하고 근거 문구를 만든다', () => {
    const est = estimatePrice({
      samples: [1, 2, 3, 4, 5].map(() => sample(200_000)),
      searchQuery: query,
      conditionScore: 8,
      referencePrice: null,
    })
    expect(est).toMatchObject({ source: 'web', averagePrice: 200_000, sampleCount: 5, recommendedPrice: 144_000 })
    expect(est.basis).toBe('인기 상품 5개 평균 200,000원 × 80% × 상태 8점(0.9)')
  })

  it('표본 4개여도 그 평균으로 추천가를 내고 참고용이라고 알린다', () => {
    const est = estimatePrice({
      samples: [1, 2, 3, 4].map((i) => sample(100_000 * i)),
      searchQuery: query,
      conditionScore: 8,
      referencePrice: 999_000,
    })
    expect(est).toMatchObject({ source: 'web', averagePrice: 250_000, recommendedPrice: 180_000, sampleCount: 4 })
    expect(est.basis).toBe('인기 상품 4개 평균 250,000원 × 80% × 상태 8점(0.9) · 표본이 적어 참고용이에요')
  })

  it('표본 1개여도 그 가격으로 추천가를 낸다', () => {
    const est = estimatePrice({ samples: [sample(200_000)], searchQuery: query, conditionScore: 8, referencePrice: null })
    expect(est).toMatchObject({ source: 'web', averagePrice: 200_000, recommendedPrice: 144_000, sampleCount: 1 })
  })

  it('표본 1~2개이고 기준가가 있으면 기준가를 쓰고 찾은 표본은 참고로 보여 준다', () => {
    const one = estimatePrice({ samples: [sample(300_000)], searchQuery: query, conditionScore: 8, referencePrice: 200_000 })
    expect(one).toMatchObject({ source: 'reference', averagePrice: 200_000, recommendedPrice: 144_000, sampleCount: 1 })
    expect(one.samples).toHaveLength(1)
    expect(one.basis).toBe('찾은 상품이 1개뿐이라 기준가 200,000원 사용 × 80% × 상태 8점(0.9) · 찾은 상품 가격 300,000원은 참고만 해 주세요')

    const two = estimatePrice({
      samples: [sample(300_000), sample(500_000)],
      searchQuery: query,
      conditionScore: 8,
      referencePrice: 200_000,
    })
    expect(two).toMatchObject({ source: 'reference', recommendedPrice: 144_000, sampleCount: 2 })
    expect(two.basis).toContain('찾은 상품 평균 400,000원은 참고만 해 주세요')
  })

  it('표본 3개면 기준가가 있어도 찾은 표본 평균을 쓴다', () => {
    const est = estimatePrice({
      samples: [sample(100_000), sample(200_000), sample(300_000)],
      searchQuery: query,
      conditionScore: 8,
      referencePrice: 999_000,
    })
    expect(est).toMatchObject({ source: 'web', averagePrice: 200_000, sampleCount: 3 })
  })

  it('표본 0개면 기준가를 쓴다', () => {
    const est = estimatePrice({ samples: [], searchQuery: query, conditionScore: 8, referencePrice: 200_000 })
    expect(est).toMatchObject({ source: 'reference', averagePrice: 200_000, recommendedPrice: 144_000, sampleCount: 0 })
  })

  it('표본 0개이고 기준가도 없으면 직접 입력', () => {
    const est = estimatePrice({ samples: [], searchQuery: query, conditionScore: 8, referencePrice: null })
    expect(est).toMatchObject({ source: 'manual', averagePrice: null, recommendedPrice: null })
  })

  it('popularity 상위 10개만 쓴다', () => {
    // 인기 상위 10개는 200,000원, 하위·인기 없음 5개는 1,000,000원 → 상위 10개만 쓰면 평균 200,000원
    const popular = Array.from({ length: 10 }, (_, i) => sample(200_000, 1000 - i))
    const unpopular = [sample(1_000_000, 3), sample(1_000_000, 1), sample(1_000_000, null), sample(1_000_000, null), sample(1_000_000, 0)]
    const est = estimatePrice({ samples: [...unpopular, ...popular], searchQuery: query, conditionScore: 8, referencePrice: null })
    expect(est.sampleCount).toBe(10)
    expect(est.samples.every((s) => s.price === 200_000)).toBe(true)
    expect(est.averagePrice).toBe(200_000)
    expect(est.basis.startsWith('인기 상품 10개 평균 200,000원')).toBe(true)
  })

  it('부속품·묶음 표본은 빼고 계산한다', () => {
    const samples = [
      ...[1, 2, 3, 4].map(() => sample(200_000)),
      sample(5_000, null, '4인 테이블 교체용 다리 부품'),
      sample(800_000, null, '원목 테이블 2개 묶음'),
    ]
    const est = estimatePrice({ samples, searchQuery: query, conditionScore: 8, referencePrice: 150_000 })
    expect(est).toMatchObject({ source: 'web', sampleCount: 4, averagePrice: 200_000 })
  })

  it('표본이 모두 다른 품목이면 0개로 보고 기준가를 쓴다', () => {
    const samples = [sample(5_000, null, '테이블 교체용 다리 부품')]
    const est = estimatePrice({ samples, searchQuery: query, conditionScore: 8, referencePrice: 150_000 })
    expect(est.source).toBe('reference')
  })
})

describe('pickPopular', () => {
  it('popularity 큰 순서, 없는 표본은 원래 순서대로 뒤에', () => {
    const list = [sample(1, null), sample(2, 5), sample(3, null), sample(4, 50)]
    expect(pickPopular(list, 3).map((s) => s.price)).toEqual([4, 2, 1])
  })
})

describe('trimmedMean', () => {
  it('10개면 가장 싼 것과 가장 비싼 것을 하나씩 빼고 평균', () => {
    const prices = [1, 100, 100, 100, 100, 100, 100, 100, 100, 10_000]
    expect(trimmedMean(prices)).toBe(100)
  })

  it('5개 이상이면 위아래 최소 1개씩 뺀다', () => {
    expect(trimmedMean([1, 100, 100, 100, 10_000])).toBe(100)
    expect(trimmedMean([1, 100, 100, 100, 100, 100, 100, 100, 10_000])).toBe(100)
  })

  it('4개 이하면 빼지 않는다', () => {
    expect(trimmedMean([100, 200, 300, 400])).toBe(250)
  })

  it('20개면 10%(2개)씩 뺀다', () => {
    const prices = [1, 2, ...Array.from({ length: 16 }, () => 100), 10_000, 20_000]
    expect(trimmedMean(prices)).toBe(100)
  })
})

describe('isOtherProduct', () => {
  it('검색어에 없는 세트·부품·묶음은 다른 품목', () => {
    expect(isOtherProduct('테이블 의자 세트', '원목 테이블')).toBe(true)
    expect(isOtherProduct('테이블 의자 세트', '테이블 의자 세트')).toBe(false)
    expect(isOtherProduct('1+1 원목 의자', '원목 의자')).toBe(true)
    expect(isOtherProduct('원목 테이블 1200x600', '원목 테이블')).toBe(false)
  })
})
