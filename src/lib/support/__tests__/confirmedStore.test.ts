import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  EMPTY_CONFIRMED,
  SUPPORT_CONFIRMED_STORAGE_KEY,
  getConfirmed,
  setConfirmedIn,
  setSupportConfirmed,
} from '../store/confirmedStore'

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

describe('setConfirmedIn', () => {
  it('확정하면 id가 추가되고, 같은 id는 한 번만 들어간다', () => {
    expect(setConfirmedIn([], 'a', true)).toEqual(['a'])
    expect(setConfirmedIn(['a'], 'a', true)).toEqual(['a'])
  })
  it('확정을 취소하면 id가 빠진다', () => {
    expect(setConfirmedIn(['a', 'b'], 'a', false)).toEqual(['b'])
  })
})

describe('확정 저장소', () => {
  it('저장소가 없으면 빈 값', () => {
    vi.stubGlobal('localStorage', undefined)
    expect(getConfirmed()).toBe(EMPTY_CONFIRMED)
  })
  it('확정·취소가 저장된다', () => {
    vi.stubGlobal('localStorage', createMemoryStorage())
    setSupportConfirmed('a', true)
    setSupportConfirmed('b', true)
    expect(getConfirmed()).toEqual(['a', 'b'])
    setSupportConfirmed('a', false)
    expect(getConfirmed()).toEqual(['b'])
  })
  it('손상된 저장값은 문자열 id만 남긴다', () => {
    const storage = createMemoryStorage()
    storage.setItem(SUPPORT_CONFIRMED_STORAGE_KEY, JSON.stringify(['a', 1, null, 'a']))
    vi.stubGlobal('localStorage', storage)
    expect(getConfirmed()).toEqual(['a'])
  })
})
