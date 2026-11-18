import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setItemStatus, toggleChecklistItem } from '../logic/progress'
import {
  ROADMAP_PROGRESS_STORAGE_KEY,
  clearRoadmapProgress,
  getRoadmapProgress,
  saveRoadmapProgress,
  subscribeRoadmapProgress,
  updateRoadmapProgress,
} from '../store/progressStore'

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

const sample = setItemStatus({}, 'lease.notify-landlord', 'done', '2026-11-12')

beforeEach(() => {
  vi.stubGlobal('localStorage', createMemoryStorage())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('getRoadmapProgress', () => {
  it('저장된 기록이 없으면 빈 객체이고, 매번 같은 객체다', () => {
    expect(getRoadmapProgress()).toEqual({})
    expect(getRoadmapProgress()).toBe(getRoadmapProgress())
  })

  it('저장값이 그대로면 같은 객체를 돌려준다 (React 리렌더링 안정성)', () => {
    saveRoadmapProgress(sample)
    expect(getRoadmapProgress()).toBe(getRoadmapProgress())
  })

  it('손상된 저장값은 빈 객체, 잘못된 항목은 걸러낸다', () => {
    localStorage.setItem(ROADMAP_PROGRESS_STORAGE_KEY, '{망가진 JSON')
    expect(getRoadmapProgress()).toEqual({})
    localStorage.setItem(
      ROADMAP_PROGRESS_STORAGE_KEY,
      JSON.stringify({ a: { status: 'done', updatedAt: '2026-11-12', checked: [] }, b: { status: '???' } }),
    )
    expect(Object.keys(getRoadmapProgress())).toEqual(['a'])
  })

  it('저장소를 쓸 수 없는 환경이면 빈 객체', () => {
    vi.stubGlobal('localStorage', undefined)
    expect(getRoadmapProgress()).toEqual({})
  })
})

describe('saveRoadmapProgress', () => {
  it('정해진 키에 저장하고 다시 읽을 수 있다', () => {
    saveRoadmapProgress(sample)
    expect(localStorage.getItem('closure-navigator:roadmap-progress:v1')).not.toBeNull()
    expect(getRoadmapProgress()).toEqual(sample)
  })

  it('저장소를 쓸 수 없으면 오류를 낸다', () => {
    vi.stubGlobal('localStorage', undefined)
    expect(() => saveRoadmapProgress(sample)).toThrow()
  })
})

describe('updateRoadmapProgress', () => {
  it('현재 값을 받아 고친 결과를 저장하고 돌려준다', () => {
    saveRoadmapProgress(sample)
    const next = updateRoadmapProgress((p) => toggleChecklistItem(p, 'lease.notify-landlord', '내용증명', '2026-11-13'))
    expect(next['lease.notify-landlord']?.checked).toEqual(['내용증명'])
    expect(getRoadmapProgress()).toEqual(next)
  })

  it('바뀐 것이 없으면 저장하지 않고 알리지도 않는다', () => {
    saveRoadmapProgress(sample)
    const listener = vi.fn()
    const unsubscribe = subscribeRoadmapProgress(listener)
    updateRoadmapProgress((p) => setItemStatus(p, 'lease.notify-landlord', 'done', '2026-11-20'))
    expect(listener).not.toHaveBeenCalled()
    expect(getRoadmapProgress()['lease.notify-landlord']?.updatedAt).toBe('2026-11-12')
    unsubscribe()
  })
})

describe('clearRoadmapProgress', () => {
  it('저장된 기록을 지운다', () => {
    saveRoadmapProgress(sample)
    clearRoadmapProgress()
    expect(getRoadmapProgress()).toEqual({})
    expect(localStorage.getItem(ROADMAP_PROGRESS_STORAGE_KEY)).toBeNull()
  })
})

describe('subscribeRoadmapProgress', () => {
  it('저장·수정·삭제할 때마다 알리고, 해제하면 더 알리지 않는다', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeRoadmapProgress(listener)

    saveRoadmapProgress(sample)
    updateRoadmapProgress((p) => setItemStatus(p, 'staff.inform', 'doing', '2026-11-12'))
    clearRoadmapProgress()
    expect(listener).toHaveBeenCalledTimes(3)

    unsubscribe()
    saveRoadmapProgress(sample)
    expect(listener).toHaveBeenCalledTimes(3)
  })
})
