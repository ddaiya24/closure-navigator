import { describe, expect, it } from 'vitest'
import type { DetectedItem, DisposalSession } from '../types'
import {
  addAnalysisUsage,
  clearDisposalData,
  DISPOSAL_STORAGE_KEY,
  getCachedSamples,
  getRemainingAnalyses,
  loadSession,
  localDateString,
  saveCachedSamples,
  saveSession,
} from '../store/disposalStore'
import { toDisposalItems } from '../logic/toDisposalItems'

/** limit보다 긴 값을 저장하면 QuotaExceeded처럼 예외를 던지는 저장소 */
function memoryStorage(limit = Infinity) {
  const map = new Map<string, string>()
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (v.length > limit) throw new DOMException('full', 'QuotaExceededError')
      map.set(k, v)
    },
  }
}

const item = (id: string, over: Partial<DetectedItem> = {}): DetectedItem => ({
  id,
  photoIndex: 0,
  name: `품목${id}`,
  category: '테이블',
  quantity: 2,
  material: null,
  conditionScore: 8,
  conditionReason: '',
  confidence: 'high',
  searchQuery: '테이블',
  boxes: [],
  ...over,
})

function session(over: Partial<DisposalSession> = {}): DisposalSession {
  return {
    photos: [
      { id: 'p1', fileName: 'a.jpg', originalBytes: 1, width: 10, height: 10, bytes: 1, mediaType: 'image/jpeg', dataUrl: 'data:image/jpeg;base64,' + 'A'.repeat(2000) },
    ],
    analysis: { p1: { status: 'done', count: 2 } },
    items: [item('a'), item('b')],
    itemsConfirmed: true,
    step: 'price',
    confirmedPrices: { a: 100_000 },
    listings: { a: { title: '제목', body: '본문' } },
    customCovers: { a: 'data:image/jpeg;base64,' + 'B'.repeat(2000) },
    sales: {},
    photosDropped: false,
    updatedAt: '2026-11-23T00:00:00.000Z',
    ...over,
  }
}

describe('saveSession·loadSession', () => {
  it('저장한 작업 상태를 그대로 불러온다(새로고침해도 유지)', () => {
    const storage = memoryStorage()
    const s = session()
    expect(saveSession(s, storage)).toEqual({ ok: true, photosDropped: false })
    expect(loadSession(storage)).toEqual(s)
  })

  it('한도를 넘으면 사진만 빼고 저장하고 알려 준다', () => {
    const storage = memoryStorage()
    const result = saveSession(session(), storage, 1000)
    expect(result).toEqual({ ok: true, photosDropped: true })
    const loaded = loadSession(storage)!
    expect(loaded.photos[0].dataUrl).toBeNull()
    expect(loaded.customCovers).toEqual({})
    expect(loaded.items).toHaveLength(2)
    expect(loaded.listings.a.title).toBe('제목')
  })

  it('브라우저가 거절해도(용량 초과) 사진을 빼고 다시 저장한다', () => {
    const storage = memoryStorage(1500)
    expect(saveSession(session(), storage)).toEqual({ ok: true, photosDropped: true })
    expect(loadSession(storage)!.photos[0].dataUrl).toBeNull()
  })

  it('가격 캐시와 작업 상태가 서로를 지우지 않는다', () => {
    const storage = memoryStorage()
    saveCachedSamples('테이블', [], storage)
    saveSession(session(), storage)
    saveCachedSamples('의자', [], storage)
    expect(loadSession(storage)).not.toBeNull()
    expect(getCachedSamples('테이블', storage)).toEqual([])
  })
})

describe('하루 분석 횟수', () => {
  it('하루 20장에서 쓴 만큼 줄고, 날짜가 바뀌면 다시 20장', () => {
    const storage = memoryStorage()
    expect(getRemainingAnalyses('2026-11-23', storage)).toBe(20)
    addAnalysisUsage(3, '2026-11-23', storage)
    addAnalysisUsage(1, '2026-11-23', storage)
    expect(getRemainingAnalyses('2026-11-23', storage)).toBe(16)
    expect(getRemainingAnalyses('2026-11-24', storage)).toBe(20)
  })

  it('20장을 넘게 써도 남은 횟수는 0', () => {
    const storage = memoryStorage()
    addAnalysisUsage(25, '2026-11-23', storage)
    expect(getRemainingAnalyses('2026-11-23', storage)).toBe(0)
  })

  it('localDateString은 브라우저 기준 YYYY-MM-DD', () => {
    expect(localDateString(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})

describe('clearDisposalData', () => {
  it('작업 상태와 가격 캐시는 지우고 분석 횟수는 남긴다', () => {
    const storage = memoryStorage()
    saveSession(session(), storage)
    saveCachedSamples('테이블', [], storage)
    addAnalysisUsage(5, '2026-11-23', storage)
    clearDisposalData(storage)
    expect(loadSession(storage)).toBeNull()
    expect(getCachedSamples('테이블', storage)).toBeNull()
    expect(getRemainingAnalyses('2026-11-23', storage)).toBe(15)
    expect(JSON.parse(storage.map.get(DISPOSAL_STORAGE_KEY)!).version).toBe(1)
  })
})

describe('toDisposalItems (재무 연동)', () => {
  it('가격 확정된 품목만, estimatedPrice = 단가 × 수량', () => {
    expect(toDisposalItems(session())).toEqual([
      { itemId: 'a', itemName: '품목a', estimatedPrice: 200_000, actualSalePrice: null, status: 'pending' },
    ])
  })

  it('판매 상태와 실제 판매액을 넘긴다(판매 완료일 때만 판매액)', () => {
    const s = session({
      confirmedPrices: { a: 100_000, b: 50_000 },
      sales: { a: { status: 'sold', actualSalePrice: 180_000 }, b: { status: 'reserved', actualSalePrice: 90_000 } },
    })
    expect(toDisposalItems(s)).toEqual([
      { itemId: 'a', itemName: '품목a', estimatedPrice: 200_000, actualSalePrice: 180_000, status: 'sold' },
      { itemId: 'b', itemName: '품목b', estimatedPrice: 100_000, actualSalePrice: null, status: 'reserved' },
    ])
  })

  it('목록이나 가격을 확정하지 않았으면 빈 배열', () => {
    expect(toDisposalItems(null)).toEqual([])
    expect(toDisposalItems(session({ itemsConfirmed: false }))).toEqual([])
    expect(toDisposalItems(session({ confirmedPrices: null }))).toEqual([])
  })
})
