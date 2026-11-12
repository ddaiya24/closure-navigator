import { describe, expect, it } from 'vitest'
import { inferLicensedIndustry } from './industry'
import { INDUSTRIES, INDUSTRY_LABELS } from './labels'
import { createMockDiagnosis } from './mockDiagnosis'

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
    expect(INDUSTRIES.map((i) => INDUSTRY_LABELS[i])).toEqual(['식당·카페', '미용실', '소매점', '온라인판매', '기타'])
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
