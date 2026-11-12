import { afterEach, describe, expect, it } from 'vitest'
import { addDays } from './date'
import { getHolidayName, getHolidays, setHolidays } from './holidays'

afterEach(() => {
  setHolidays()
})

describe('기본 공휴일 목록', () => {
  it('2026~2027년의 실제 존재하는 날짜만 들어 있다', () => {
    for (const date of getHolidays()) {
      expect(date, date).toMatch(/^202[67]-\d{2}-\d{2}$/)
      expect(() => addDays(date, 0), date).not.toThrow()
    }
  })

  it('주요 공휴일이 들어 있다', () => {
    expect(getHolidayName('2026-02-17')).toBe('설날')
    expect(getHolidayName('2026-09-25')).toBe('추석')
    expect(getHolidayName('2027-12-25')).toBe('성탄절')
    expect(getHolidayName('2026-11-12')).toBeNull()
  })
})

describe('setHolidays', () => {
  it('목록을 교체하고, 인자 없이 부르면 기본 목록으로 돌아간다', () => {
    setHolidays({ '2030-01-01': '신정' })
    expect([...getHolidays()]).toEqual(['2030-01-01'])
    setHolidays()
    expect(getHolidays().has('2026-01-01')).toBe(true)
  })
})
