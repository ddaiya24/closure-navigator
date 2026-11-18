import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMockDiagnosis } from '../mockDiagnosis'
import {
  DIAGNOSIS_STORAGE_KEY,
  clearDiagnosis,
  getDiagnosis,
  saveDiagnosis,
  subscribeDiagnosis,
  updateDiagnosis,
} from '../store'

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

const sample = createMockDiagnosis('2026-11-12')

beforeEach(() => {
  vi.stubGlobal('localStorage', createMemoryStorage())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('getDiagnosis', () => {
  it('저장된 정보가 없으면 null', () => {
    expect(getDiagnosis()).toBeNull()
  })

  it('저장값이 그대로면 같은 객체를 돌려준다 (React 리렌더링 안정성)', () => {
    saveDiagnosis(sample)
    expect(getDiagnosis()).toBe(getDiagnosis())
  })

  it('손상된 저장값은 null', () => {
    localStorage.setItem(DIAGNOSIS_STORAGE_KEY, '{망가진 JSON')
    expect(getDiagnosis()).toBeNull()
    localStorage.setItem(DIAGNOSIS_STORAGE_KEY, '"문자열"')
    expect(getDiagnosis()).toBeNull()
  })

  it('해지 통보 기간이 빠져 있으면 기본값 2개월로 채운다', () => {
    const { leaseNoticeMonths: _omitted, ...rest } = sample
    localStorage.setItem(DIAGNOSIS_STORAGE_KEY, JSON.stringify(rest))
    expect(getDiagnosis()?.leaseNoticeMonths).toBe(2)
  })

  it('저장소를 쓸 수 없는 환경이면 null', () => {
    vi.stubGlobal('localStorage', undefined)
    expect(getDiagnosis()).toBeNull()
  })
})

describe('saveDiagnosis', () => {
  it('정해진 키에 저장하고 다시 읽을 수 있다', () => {
    saveDiagnosis(sample)
    expect(localStorage.getItem('closure-navigator:diagnosis:v1')).not.toBeNull()
    expect(getDiagnosis()).toEqual(sample)
  })

  it('저장소를 쓸 수 없으면 오류를 낸다', () => {
    vi.stubGlobal('localStorage', undefined)
    expect(() => saveDiagnosis(sample)).toThrow()
  })
})

describe('updateDiagnosis', () => {
  it('일부 필드만 바꾸고 나머지는 유지한다', () => {
    saveDiagnosis(sample)
    const next = updateDiagnosis({ employeeCount: 5 })
    expect(next?.employeeCount).toBe(5)
    expect(next?.closureDate).toBe(sample.closureDate)
    expect(getDiagnosis()).toEqual(next)
  })

  it('저장된 정보가 없으면 저장하지 않고 null', () => {
    expect(updateDiagnosis({ employeeCount: 5 })).toBeNull()
    expect(getDiagnosis()).toBeNull()
  })

  it('업종을 바꾸면 허가·신고 업종 여부를 다시 계산한다', () => {
    saveDiagnosis(sample)
    expect(updateDiagnosis({ industry: 'retail' })?.isLicensedIndustry).toBe(false)
  })

  it('업종과 함께 허가·신고 업종 여부를 직접 주면 그 값을 쓴다', () => {
    saveDiagnosis(sample)
    expect(updateDiagnosis({ industry: 'retail', isLicensedIndustry: true })?.isLicensedIndustry).toBe(true)
  })
})

describe('clearDiagnosis', () => {
  it('저장된 정보를 지운다', () => {
    saveDiagnosis(sample)
    clearDiagnosis()
    expect(getDiagnosis()).toBeNull()
    expect(localStorage.getItem(DIAGNOSIS_STORAGE_KEY)).toBeNull()
  })
})

describe('subscribeDiagnosis', () => {
  it('저장·수정·삭제할 때마다 알리고, 해제하면 더 알리지 않는다', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeDiagnosis(listener)

    saveDiagnosis(sample)
    updateDiagnosis({ employeeCount: 3 })
    clearDiagnosis()
    expect(listener).toHaveBeenCalledTimes(3)

    unsubscribe()
    saveDiagnosis(sample)
    expect(listener).toHaveBeenCalledTimes(3)
  })
})
