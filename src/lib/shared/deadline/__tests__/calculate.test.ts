import { describe, expect, it } from 'vitest'
import type { Diagnosis } from '../../diagnosis'
import { createMockDiagnosis } from '../../diagnosis/mockDiagnosis'
import { adjustToBusinessDay, calculateDeadline, isBusinessDay } from '../calculate'
import { getHolidays } from '../holidays'
import { DEADLINE_RULES } from '../rules'
import type { DeadlineRule } from '../types'

const holidays = getHolidays()
const none: ReadonlySet<string> = new Set()

function diagnosis(overrides: Partial<Diagnosis> = {}): Diagnosis {
  return { ...createMockDiagnosis('2026-11-12'), ...overrides }
}

function calc(rule: DeadlineRule, d: Partial<Diagnosis>, h: ReadonlySet<string> = holidays) {
  return calculateDeadline(rule, diagnosis(d), h)
}

describe('isBusinessDay', () => {
  it('주말과 공휴일은 영업일이 아니다', () => {
    expect(isBusinessDay('2026-04-24', holidays)).toBe(true) // 금
    expect(isBusinessDay('2026-04-25', holidays)).toBe(false) // 토
    expect(isBusinessDay('2026-04-26', holidays)).toBe(false) // 일
    expect(isBusinessDay('2026-05-05', holidays)).toBe(false) // 어린이날(화)
  })
})

describe('월말·연말 경계', () => {
  it('12월 31일 + 1일은 다음 해 1월 1일이고, 신정·주말을 지나 월요일로 미뤄진다', () => {
    const rule: DeadlineRule = { base: 'closureDate', kind: 'offsetDays', value: 1, shift: 'forward' }
    expect(calc(rule, { closureDate: '2026-12-31' }, none)).toEqual({
      date: '2027-01-01',
      originalDate: '2027-01-01',
      adjusted: false,
    })
    expect(calc(rule, { closureDate: '2026-12-31' })).toEqual({
      date: '2027-01-04',
      originalDate: '2027-01-01',
      adjusted: true,
    })
  })

  it('12월에 폐업하면 부가세 마감은 다음 해 1월 25일이다', () => {
    expect(calc(DEADLINE_RULES.vatFinal, { closureDate: '2026-12-15' })?.date).toBe('2027-01-25')
  })

  it('다음 달에 없는 날짜는 그 달 말일로 맞춘다', () => {
    const rule: DeadlineRule = { base: 'closureDate', kind: 'nextMonthDay', value: 31, shift: 'forward' }
    expect(calc(rule, { closureDate: '2027-01-10' }, none)?.originalDate).toBe('2027-02-28')
  })
})

describe('1월 31일 + 1개월', () => {
  const rule: DeadlineRule = { base: 'closureDate', kind: 'offsetMonths', value: 1, shift: 'forward' }

  it('2월 28일(토)이 되고, 주말만 보면 3월 2일(월)로 미뤄진다', () => {
    expect(calc(rule, { closureDate: '2026-01-31' }, none)).toEqual({
      date: '2026-03-02',
      originalDate: '2026-02-28',
      adjusted: true,
    })
  })

  it('삼일절과 대체공휴일까지 이어지면 3월 3일(화)로 미뤄진다', () => {
    expect(calc(rule, { closureDate: '2026-01-31' })?.date).toBe('2026-03-03')
  })
})

describe('법정 기한', () => {
  it('부가세 마감일이 토요일이면 월요일로 미뤄진다', () => {
    // 3월 폐업 → 4월 25일(토) → 4월 27일(월)
    expect(calc(DEADLINE_RULES.vatFinal, { closureDate: '2026-03-20' })).toEqual({
      date: '2026-04-27',
      originalDate: '2026-04-25',
      adjusted: true,
    })
  })

  it('해고 예고일이 일요일이면 금요일로 당겨진다', () => {
    // 퇴직일 5월 12일 - 30일 = 4월 12일(일) → 4월 10일(금)
    expect(calc(DEADLINE_RULES.dismissalNotice, { closureDate: '2026-05-12' })).toEqual({
      date: '2026-04-10',
      originalDate: '2026-04-12',
      adjusted: true,
    })
  })

  it('종합소득세는 다음 해 5월 31일이고, 일요일이면 6월 1일로 미뤄진다', () => {
    expect(calc(DEADLINE_RULES.incomeTax, { closureDate: '2026-08-01' })?.date).toBe('2027-05-31')
    expect(calc(DEADLINE_RULES.incomeTax, { closureDate: '2025-08-01' })).toEqual({
      date: '2026-06-01',
      originalDate: '2026-05-31',
      adjusted: true,
    })
  })

  it('영업일이면 옮기지 않는다', () => {
    expect(calc(DEADLINE_RULES.businessClosure, { closureDate: '2026-11-12' })).toEqual({
      date: '2026-11-12',
      originalDate: '2026-11-12',
      adjusted: false,
    })
  })
})

describe('공휴일과 주말이 이어질 때', () => {
  it('추석 연휴(목~토)와 일요일을 지나 월요일로 미뤄진다', () => {
    expect(adjustToBusinessDay('2026-09-24', 'forward', holidays)).toBe('2026-09-28')
  })

  it('설 연휴(토~월)와 대체공휴일(화)에서 앞당기면 금요일이 된다', () => {
    expect(adjustToBusinessDay('2027-02-09', 'backward', holidays)).toBe('2027-02-05')
  })

  it('제헌절(금)과 주말을 지나 월요일로 미뤄진다', () => {
    expect(adjustToBusinessDay('2026-07-17', 'forward', holidays)).toBe('2026-07-20')
  })
})

describe('진단 정보에서 읽는 값', () => {
  it('임대 만료일에서 해지 통보 기간만큼 앞당긴다', () => {
    const d = { isLeased: true, leaseEndDate: '2027-07-12', leaseNoticeMonths: 2 }
    expect(calc(DEADLINE_RULES.leaseNotice, d)?.date).toBe('2027-05-12')
    expect(calc(DEADLINE_RULES.leaseNotice, { ...d, leaseNoticeMonths: 3 })?.date).toBe('2027-04-12')
  })
})

describe('기준일이 없을 때', () => {
  it('임차 중이 아니면 임대 만료일 기준 규칙은 null', () => {
    expect(calc(DEADLINE_RULES.leaseNotice, { isLeased: false, leaseEndDate: '2027-07-12' })).toBeNull()
  })

  it('임대 만료일을 모르면 null', () => {
    expect(calc(DEADLINE_RULES.leaseNotice, { isLeased: true, leaseEndDate: undefined })).toBeNull()
  })

  it('폐업 예정일이 비어 있으면 null', () => {
    expect(calc(DEADLINE_RULES.vatFinal, { closureDate: '' })).toBeNull()
  })
})
