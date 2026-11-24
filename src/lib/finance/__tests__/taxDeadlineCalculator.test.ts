import { describe, expect, it } from 'vitest'
import { createEmptyProfile } from '../data/defaults'
import type { BusinessProfile } from '../types/finance'
import { adjustForHolidays, parseISODate } from '../utils/holidays'
import {
  buildTaxFilings,
  globalIncomeTaxPeriod,
  sortByDeadline,
  toCalendarEvents,
  vatClosureStatutoryDate,
} from '../utils/taxDeadlineCalculator'

const base: BusinessProfile = { ...createEmptyProfile(), taxType: 'general', hasEmployees: false, isLeased: true }

describe('부가가치세 폐업 확정신고 기한', () => {
  it('폐업일이 속하는 달의 다음 달 25일', () => {
    expect(vatClosureStatutoryDate('2026-03-15')).toBe('2026-04-25')
  })
  it('12월 폐업 시 다음 해 1월 25일로 연도가 바뀐다', () => {
    expect(vatClosureStatutoryDate('2026-12-31')).toBe('2027-01-25')
    expect(vatClosureStatutoryDate('2026-12-01')).toBe('2027-01-25')
  })
  it('잘못된 날짜는 null', () => {
    expect(vatClosureStatutoryDate('2026-02-30')).toBeNull()
  })
})

describe('휴일 보정', () => {
  it('토요일이면 다음 월요일로 미룬다', () => {
    // 2026-04-25 는 토요일
    const r = adjustForHolidays('2026-04-25')
    expect(r.date).toBe('2026-04-27')
    expect(r.shifted).toBe(true)
  })
  it('평일이면 그대로', () => {
    // 2027-01-25 는 월요일
    expect(adjustForHolidays('2027-01-25')).toEqual({ date: '2027-01-25', shifted: false, skipped: [] })
  })
  it('양력 고정 공휴일(성탄절)을 보정한다', () => {
    // 2025-12-25 는 목요일 (성탄절) → 12-26 금요일
    expect(adjustForHolidays('2025-12-25').date).toBe('2025-12-26')
  })
  it('주입된 공휴일 데이터를 반영한다', () => {
    expect(adjustForHolidays('2027-01-25', ['2027-01-25']).date).toBe('2027-01-26')
  })
  it('날짜 파싱 검증', () => {
    expect(parseISODate('2026-13-01')).toBeNull()
    expect(parseISODate('2028-02-29')).not.toBeNull()
  })
})

describe('종합소득세', () => {
  it('폐업한 해의 다음 해 5월', () => {
    expect(globalIncomeTaxPeriod('2026-12-31')).toEqual({ start: '2027-05-01', end: '2027-05-31' })
  })
})

describe('buildTaxFilings', () => {
  it('일반과세 개인사업자: 부가세·잔존재화·종소세 포함, 직원 없으면 원천세 제외', () => {
    const ids = buildTaxFilings({ ...base, closureDate: '2026-12-31' }).map((f) => f.id)
    expect(ids).toContain('vatClosureReturn')
    expect(ids).toContain('remainingGoodsVat')
    expect(ids).toContain('globalIncomeTax')
    expect(ids).not.toContain('withholdingTax')
  })

  it('직원이 있으면 원천세 안내를 포함하되 날짜를 단정하지 않는다', () => {
    const f = buildTaxFilings({ ...base, hasEmployees: true, closureDate: '2026-06-10' }).find(
      (x) => x.id === 'withholdingTax',
    )!
    expect(f.deadline.kind).toBe('undetermined')
    expect(f.deadline.adjustedDate).toBeNull()
  })

  it('폐업일이 없으면 날짜를 만들지 않는다', () => {
    const vat = buildTaxFilings(base).find((f) => f.id === 'vatClosureReturn')!
    expect(vat.deadline.statutoryDate).toBeNull()
    expect(vat.deadline.kind).toBe('undetermined')
  })

  it('기본 법정기한과 보정 기한을 함께 제공한다', () => {
    const vat = buildTaxFilings({ ...base, closureDate: '2026-03-10' }).find((f) => f.id === 'vatClosureReturn')!
    expect(vat.deadline.statutoryDate).toBe('2026-04-25')
    expect(vat.deadline.adjustedDate).toBe('2026-04-27')
    expect(vat.deadline.kind).toBe('adjusted')
  })

  it('법인사업자는 종소세 대신 법인세 검토 안내', () => {
    const filings = buildTaxFilings({ ...base, businessType: 'corporation', closureDate: '2026-12-31' })
    expect(filings.map((f) => f.id)).not.toContain('globalIncomeTax')
    expect(filings.find((f) => f.id === 'corporateTax')!.reviewRequired).toBe(true)
  })

  it('면세사업자는 부가세 확정신고 대신 별도 검토', () => {
    const ids = buildTaxFilings({ ...base, taxType: 'exempt', closureDate: '2026-12-31' }).map((f) => f.id)
    expect(ids).not.toContain('vatClosureReturn')
    expect(ids).toContain('exemptBusinessReport')
  })

  it('정렬 및 캘린더 이벤트 변환', () => {
    const filings = sortByDeadline(buildTaxFilings({ ...base, closureDate: '2026-12-31' }))
    expect(filings[0].deadline.adjustedDate).toBe('2027-01-25')
    const events = toCalendarEvents(filings, { vatClosureReturn: true })
    const vat = events.find((e) => e.id === 'finance-tax-vatClosureReturn')!
    expect(vat).toMatchObject({ date: '2027-01-25', completed: true, origin: 'finance-tax' })
    expect(vat.sourceUrl).toMatch(/^https:\/\//)
  })
})
