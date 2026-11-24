import { afterEach, describe, expect, it } from 'vitest'
import { addDays } from '../date'
import holidaysJson from '../holidays.json'
import { getHolidayName, getHolidays, mergeHolidaySources, setHolidays } from '../holidays'

afterEach(() => {
  setHolidays()
})

describe('공휴일 목록', () => {
  it('실제 존재하는 YYYY-MM-DD 날짜만 들어 있다 (holidays.json으로 다른 연도가 추가돼도 통과)', () => {
    for (const date of getHolidays()) {
      expect(date, date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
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

describe('mergeHolidaySources (holidays.json + 기본 목록)', () => {
  const defaults = {
    '2026-01-01': '신정',
    '2026-02-17': '설날',
    '2026-05-01': '근로자의 날',
    '2027-01-01': '신정',
  }

  it('JSON이 비어 있거나 형식이 다르면 기본 목록을 쓴다', () => {
    expect(mergeHolidaySources([], defaults)).toEqual(defaults)
    expect(mergeHolidaySources({}, defaults)).toEqual(defaults)
    expect(mergeHolidaySources(['잘못된 값', 3], defaults)).toEqual(defaults)
  })

  it('JSON에 있는 연도는 JSON만 쓰고, 이름은 기본 목록에서 빌린다', () => {
    const merged = mergeHolidaySources(['2026-01-01', '2026-02-18'], defaults)
    expect(merged['2026-01-01']).toBe('신정')
    expect(merged['2026-02-18']).toBe('공휴일')
    expect(merged['2026-02-17']).toBeUndefined() // 기본 목록에만 있던 날은 빠진다
  })

  it('JSON에 없는 연도는 기본 목록을 쓴다', () => {
    expect(mergeHolidaySources(['2026-01-01'], defaults)['2027-01-01']).toBe('신정')
  })

  it('JSON에 노동절이 빠진 연도는 채워 넣는다', () => {
    expect(mergeHolidaySources(['2025-01-01'], defaults)['2025-05-01']).toBe('노동절')
  })
})

describe('holidays.json과 기본 목록', () => {
  it('JSON이 비어 있으면 기본 목록만으로 동작한다', () => {
    const merged = mergeHolidaySources([])
    expect(merged['2026-09-25']).toBe('추석')
    expect(merged['2027-02-09']).toBe('대체공휴일(설날)')
  })

  it('기본 목록은 API로 받은 holidays.json과 같은 날짜다 (JSON이 없을 때도 같은 결과 보장)', () => {
    const fromDefaults = Object.keys(mergeHolidaySources([])).filter((d) => d < '2028').sort()
    const fromJson = (holidaysJson as string[]).filter((d) => d >= '2026' && d < '2028')
    if (fromJson.length > 0) expect(fromDefaults).toEqual(fromJson)
  })
})
