import { describe, expect, it } from 'vitest'
import { normalizePriceSamples, urlKey } from '../price/samples'

const ok = { title: '업소용 냉장고 45박스', price: 1_200_000, url: 'https://smartstore.naver.com/a/products/1', popularity: 120 }

describe('normalizePriceSamples', () => {
  it('URL 없는 가격은 버린다', () => {
    const out = normalizePriceSamples({ samples: [ok, { ...ok, url: '' }, { ...ok, url: 'javascript:alert(1)' }] }, null)
    expect(out).toEqual([ok])
  })

  it('실제 검색 결과에 없던 URL은 버린다', () => {
    const searched = new Set([urlKey('https://smartstore.naver.com/a/products/1/')])
    const out = normalizePriceSamples({ samples: [ok, { ...ok, url: 'https://made-up.example/x' }] }, searched)
    expect(out).toEqual([ok])
  })

  it('popularity가 없거나 음수면 null, 같은 URL은 하나만, 최대 15개', () => {
    const many = Array.from({ length: 20 }, (_, i) => ({ ...ok, url: `https://www.coupang.com/vp/products/${i}`, popularity: i === 0 ? -1 : undefined }))
    const out = normalizePriceSamples({ samples: [...many, many[1]] }, null)
    expect(out).toHaveLength(15)
    expect(out[0].popularity).toBeNull()
  })
})
