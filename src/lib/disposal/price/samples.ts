import { MAX_PRICE_SAMPLES } from '../config'
import type { PriceSample } from '../types'

// price API에서 모델 출력을 PriceSample[]로 정리한다. 계산은 하지 않는다.

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toHttpUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value.trim())
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null
  } catch {
    return null
  }
}

/** URL 비교용: 프로토콜·끝 슬래시·해시를 무시한다 */
export function urlKey(value: string): string {
  try {
    const url = new URL(value)
    return `${url.host}${url.pathname.replace(/\/$/, '')}${url.search}`.toLowerCase()
  } catch {
    return value.toLowerCase()
  }
}

/**
 * - 출처 URL이 없거나 http(s)가 아니면 버린다
 * - searchedUrls가 있으면 실제 웹 검색 결과에 나온 URL만 남긴다(모델이 지어낸 링크 방지)
 * - 가격은 양의 정수(원), popularity는 0 이상 정수 또는 null
 * - 같은 URL은 하나만, 최대 15개
 */
export function normalizePriceSamples(raw: unknown, searchedUrls: Set<string> | null): PriceSample[] {
  if (!isRecord(raw) || !Array.isArray(raw.samples)) return []
  const seen = new Set<string>()
  const result: PriceSample[] = []
  for (const s of raw.samples) {
    if (!isRecord(s)) continue
    const url = toHttpUrl(s.url)
    if (!url) continue
    const key = urlKey(url)
    if (seen.has(key)) continue
    if (searchedUrls && !searchedUrls.has(key)) continue
    const title = typeof s.title === 'string' ? s.title.trim() : ''
    const price = typeof s.price === 'number' && Number.isFinite(s.price) ? Math.round(s.price) : 0
    if (!title || price <= 0) continue
    const pop = typeof s.popularity === 'number' && Number.isFinite(s.popularity) && s.popularity >= 0 ? Math.round(s.popularity) : null
    seen.add(key)
    result.push({ title, price, url, popularity: pop })
    if (result.length >= MAX_PRICE_SAMPLES) break
  }
  return result
}
