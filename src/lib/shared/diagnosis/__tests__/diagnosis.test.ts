import { describe, expect, it } from 'vitest'
import { hasEmployees, hasPhysicalStore } from '../helpers'
import { inferLicensedIndustry } from '../industry'
import { INDUSTRIES, INDUSTRY_LABELS } from '../labels'
import { createMockDiagnosis } from '../mockDiagnosis'

describe('inferLicensedIndustry', () => {
  it('식당·카페, 미용실, 온라인판매는 허가·신고 업종', () => {
    expect(inferLicensedIndustry('restaurant')).toBe(true)
    expect(inferLicensedIndustry('beauty')).toBe(true)
    expect(inferLicensedIndustry('online')).toBe(true)
  })

  it('소매점, 기타는 기본적으로 아님', () => {
    expect(inferLicensedIndustry('retail')).toBe(false)
    expect(inferLicensedIndustry('other')).toBe(false)
  })
})

describe('라벨', () => {
  it('모든 업종에 한국어 라벨이 있다', () => {
    expect(INDUSTRIES.map((i) => INDUSTRY_LABELS[i])).toEqual(['식당·카페', '미용실', '소매점', '온라인판매', '서비스', '기타'])
  })
})

describe('createMockDiagnosis', () => {
  it('직원 2명인 임대 중 식당, 폐업 예정일은 기준일 3개월 뒤', () => {
    const mock = createMockDiagnosis('2026-11-12')
    expect(mock.industry).toBe('restaurant')
    expect(mock.isLicensedIndustry).toBe(true)
    expect(mock.employeeCount).toBe(2)
    expect(mock.isLeased).toBe(true)
    expect(mock.closureDate).toBe('2027-02-12')
  })
})

describe('판단 함수 (새 필드 우선, 예전 데이터 호환)', () => {
  const base = createMockDiagnosis('2026-11-12')

  it('hasEmployees: hasEmployees가 있으면 그 값, 없으면 직원 수로 판단', () => {
    expect(hasEmployees({ ...base, hasEmployees: true, employeeCount: 0 })).toBe(true) // 있음, 인원 미입력
    expect(hasEmployees({ ...base, hasEmployees: false, employeeCount: 0 })).toBe(false)
    expect(hasEmployees({ ...base, hasEmployees: undefined, employeeCount: 3 })).toBe(true)
    expect(hasEmployees({ ...base, hasEmployees: undefined, employeeCount: 0 })).toBe(false)
  })

  it('hasPhysicalStore: 사업장 형태가 있으면 그 값, 없으면 임차·업종으로 판단', () => {
    expect(hasPhysicalStore({ ...base, storeType: 'nonStore', isLeased: false })).toBe(false)
    expect(hasPhysicalStore({ ...base, storeType: 'store', industry: 'online', isLeased: false })).toBe(true)
    expect(hasPhysicalStore({ ...base, storeType: undefined, industry: 'online', isLeased: false })).toBe(false)
    expect(hasPhysicalStore({ ...base, storeType: undefined, industry: 'restaurant', isLeased: false })).toBe(true)
  })

  it('서비스 업종은 허가·신고 업종 기본값이 아니다', () => {
    expect(inferLicensedIndustry('service')).toBe(false)
  })
})
