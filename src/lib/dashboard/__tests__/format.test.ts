import { describe, expect, it } from 'vitest'
import { dDayText, formatFullDate, formatManwon, formatRelativeTime, formatShortDate, formatWon } from '../format'

describe('날짜 형식', () => {
  it('폐업 예정일은 연도와 요일까지', () => {
    expect(formatFullDate('2027-02-28')).toBe('2027년 2월 28일 (일)')
  })

  it('짧은 날짜는 올해면 연도를 뺀다', () => {
    expect(formatShortDate('2026-11-30', '2026-11-30')).toBe('11월 30일 (월)')
    expect(formatShortDate('2027-01-14', '2026-11-30')).toBe('2027년 1월 14일 (목)')
  })

  it('D-day 표시', () => {
    expect(dDayText(0)).toBe('D-day')
    expect(dDayText(15)).toBe('D-15')
    expect(dDayText(-3)).toBe('D+3')
  })
})

describe('금액 형식', () => {
  it('원 단위는 천 단위 쉼표', () => {
    expect(formatWon(5_800_000)).toBe('5,800,000원')
    expect(formatWon(-1_200_000)).toBe('−1,200,000원')
  })

  it('만 원 단위로 나누어떨어지면 만 원으로', () => {
    expect(formatManwon(7_000_000)).toBe('700만 원')
    expect(formatManwon(12_500_000)).toBe('1,250만 원')
    expect(formatManwon(1_234_567)).toBe('1,234,567원')
  })
})

describe('상대 시각', () => {
  const now = new Date('2026-11-30T12:00:00+09:00')

  it.each([
    ['2026-11-30T11:59:30+09:00', '방금 전'],
    ['2026-11-30T11:48:00+09:00', '12분 전'],
    ['2026-11-30T10:00:00+09:00', '2시간 전'],
    ['2026-11-29T09:00:00+09:00', '어제'],
    ['2026-11-27T12:00:00+09:00', '3일 전'],
  ])('%s → %s', (iso, expected) => {
    expect(formatRelativeTime(iso, now)).toBe(expected)
  })

  it('일주일이 넘으면 날짜', () => {
    expect(formatRelativeTime('2026-11-02T12:00:00+09:00', now)).toBe('11월 2일')
  })
})
