import { describe, expect, it } from 'vitest'
import { DISPOSAL_STORAGE_KEY, getCachedSamples, normalizeQuery, saveCachedSamples } from '../store/disposalStore'

function memoryStorage() {
  const map = new Map<string, string>()
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), map }
}

const samples = [{ title: '업소용 냉장고', price: 1_000_000, url: 'https://www.coupang.com/vp/products/1', popularity: 10 }]

describe('price cache', () => {
  it('같은 검색어(공백·대소문자 차이 무시)는 저장한 결과를 돌려준다', () => {
    const storage = memoryStorage()
    expect(getCachedSamples('업소용 냉장고', storage)).toBeNull()
    saveCachedSamples('업소용  냉장고 ', samples, storage)
    expect(getCachedSamples(' 업소용 냉장고', storage)).toEqual(samples)
    expect(normalizeQuery(' A  b ')).toBe('a b')
  })

  it('팀 규칙 키에 저장하고, 깨진 값은 무시한다', () => {
    const storage = memoryStorage()
    storage.setItem(DISPOSAL_STORAGE_KEY, '{broken')
    expect(getCachedSamples('x', storage)).toBeNull()
    saveCachedSamples('x', [], storage)
    expect(JSON.parse(storage.map.get('closure-navigator:disposal:v1')!).priceCache.x.samples).toEqual([])
  })
})
