import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  EMPTY_EXTRA_INFO,
  SUPPORT_EXTRA_STORAGE_KEY,
  clearExtraInfo,
  getExtraInfo,
  normalizeExtraInfo,
  saveExtraInfo,
  subscribeExtraInfo,
  updateExtraInfo,
} from '../store/extraInfoStore'

/** 테스트 환경(node)에는 localStorage가 없어서 메모리 저장소로 대신한다 */
function createMemoryStorage(): Storage {
  const data = new Map<string, string>()
  return {
    get length() {
      return data.size
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => void data.delete(key),
    setItem: (key, value) => void data.set(key, String(value)),
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('서버 렌더링 (localStorage 없음)', () => {
  it('읽기·지우기·구독은 오류 없이 빈 값으로 동작한다', () => {
    expect(globalThis.localStorage).toBeUndefined()
    expect(getExtraInfo()).toBe(EMPTY_EXTRA_INFO)
    expect(() => clearExtraInfo()).not.toThrow()
    const unsubscribe = subscribeExtraInfo(() => {})
    expect(() => unsubscribe()).not.toThrow()
  })

  it('저장은 저장소가 없다는 오류를 낸다 (화면에서는 브라우저에서만 부른다)', () => {
    expect(() => saveExtraInfo({ annualSales: 1 })).toThrow('브라우저 저장소')
  })
})

describe('브라우저', () => {
  it(`'${SUPPORT_EXTRA_STORAGE_KEY}' 키에 저장하고 읽는다. 같은 저장값이면 같은 객체`, () => {
    vi.stubGlobal('localStorage', createMemoryStorage())
    saveExtraInfo({ region: { sido: '서울특별시' }, annualSales: 100_000_000, closureStatus: 'planned' })
    expect(JSON.parse(localStorage.getItem(SUPPORT_EXTRA_STORAGE_KEY)!)).toEqual({
      region: { sido: '서울특별시' },
      annualSales: 100_000_000,
      closureStatus: 'planned',
    })
    expect(getExtraInfo()).toBe(getExtraInfo())
  })

  it('updateExtraInfo는 일부만 바꾸고, undefined로 주면 그 답을 지운다. 구독자에게 알린다', () => {
    vi.stubGlobal('localStorage', createMemoryStorage())
    const listener = vi.fn()
    const unsubscribe = subscribeExtraInfo(listener)
    saveExtraInfo({ annualSales: 1, storeAreaPyeong: 20 })
    expect(updateExtraInfo({ storeAreaPyeong: undefined, closureStatus: 'closed' })).toEqual({ annualSales: 1, closureStatus: 'closed' })
    expect(listener).toHaveBeenCalledTimes(2)
    unsubscribe()
  })

  it('손상된 저장값은 빈 값으로 읽는다', () => {
    vi.stubGlobal('localStorage', createMemoryStorage())
    localStorage.setItem(SUPPORT_EXTRA_STORAGE_KEY, '{망가진 값')
    expect(getExtraInfo()).toEqual({})
  })
})

describe('normalizeExtraInfo', () => {
  it('알려진 필드만 올바른 타입으로 남긴다', () => {
    expect(
      normalizeExtraInfo({
        region: { sido: ' 서울특별시 ', sigungu: '' },
        storeAreaPyeong: -3,
        annualSales: '1억',
        closureStatus: 'reported',
        closedDate: '2026-11-31x',
        unknownField: 1,
      }),
    ).toEqual({ region: { sido: '서울특별시' } })
    expect(normalizeExtraInfo(null)).toEqual({})
  })
})
