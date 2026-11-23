import { describe, expect, it } from 'vitest'
import { addDays, addMonths, daysBetween, endOfMonth, todayString } from '../date'

describe('addDays', () => {
  it('월·연도를 넘겨 더한다', () => {
    expect(addDays('2026-12-25', 10)).toBe('2027-01-04')
  })
  it('음수 일수를 처리한다', () => {
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
  it('잘못된 날짜는 오류를 낸다', () => {
    expect(() => addDays('2026-02-30', 1)).toThrow()
    expect(() => addDays('2026/02/01', 1)).toThrow()
  })
})

describe('endOfMonth', () => {
  it('윤년 2월 말일을 반환한다', () => {
    expect(endOfMonth('2028-02-10')).toBe('2028-02-29')
  })
})

describe('addMonths', () => {
  it('말일이 없으면 그 달 말일로 맞춘다', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
  })
  it('연도를 넘긴다', () => {
    expect(addMonths('2026-11-15', 3)).toBe('2027-02-15')
  })
})

describe('daysBetween', () => {
  it('남은 일수를 계산한다', () => {
    expect(daysBetween('2026-11-12', '2026-12-25')).toBe(43)
    expect(daysBetween('2026-12-25', '2026-11-12')).toBe(-43)
  })
})

describe('todayString', () => {
  it('기기 시간대 기준 날짜를 YYYY-MM-DD로 만든다', () => {
    expect(todayString(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})
