import { describe, expect, it } from 'vitest'
import { formatDday, formatLongDate, formatShortDate } from '../logic/format'

describe('날짜 표시', () => {
  it('요일을 붙여 한국어로 표시한다', () => {
    expect(formatLongDate('2027-02-12')).toBe('2027년 2월 12일 (금)')
    expect(formatShortDate('2026-12-25', '2026-11-12')).toBe('12월 25일 (금)')
  })

  it('올해가 아닌 날짜에는 연도를 붙인다', () => {
    expect(formatShortDate('2027-05-31', '2026-11-12')).toBe('2027년 5월 31일 (월)')
    expect(formatShortDate('2028-05-31', '2026-11-12')).toBe('2028년 5월 31일 (수)')
    expect(formatShortDate('2025-12-31', '2026-01-02')).toBe('2025년 12월 31일 (수)')
  })
})

describe('D-day 표시', () => {
  it('남은 날, 당일, 지난 날', () => {
    expect(formatDday(3)).toBe('D-3')
    expect(formatDday(0)).toBe('D-day')
    expect(formatDday(-2)).toBe('D+2')
  })
})
