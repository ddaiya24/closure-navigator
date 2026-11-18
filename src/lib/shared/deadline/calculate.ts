import type { Diagnosis } from '../diagnosis'
import { addDays, addMonths, endOfMonth } from './date'
import type { DeadlineRule, DeadlineShift } from './types'

/**
 * 마감일 계산 (공용).
 * 로드맵과 세금 신고 가이드가 같은 날짜를 보여줘야 하므로 마감일 계산은 반드시 이 파일의 함수로만 한다.
 */

export interface DeadlineResult {
  /** 주말·공휴일 보정을 마친 마감일 (YYYY-MM-DD) */
  date: string
  /** 보정 전 날짜 */
  originalDate: string
  /** 주말·공휴일이라 날짜를 옮겼는지 */
  adjusted: boolean
}

/** 주말이나 공휴일이 아닌 날인지 */
export function isBusinessDay(date: string, holidays: ReadonlySet<string>): boolean {
  const [y, m, d] = date.split('-').map(Number)
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  return weekday !== 0 && weekday !== 6 && !holidays.has(date)
}

/** 영업일이 될 때까지 forward면 다음 날로, backward면 전날로 옮긴다 */
export function adjustToBusinessDay(date: string, shift: DeadlineShift, holidays: ReadonlySet<string>): string {
  const step = shift === 'forward' ? 1 : -1
  let current = date
  // 가장 긴 연휴(설·추석 + 주말 + 대체공휴일)도 2주를 넘지 않는다
  for (let i = 0; i < 14 && !isBusinessDay(current, holidays); i++) {
    current = addDays(current, step)
  }
  return current
}

/** 규칙의 기준일. 기준일을 알 수 없으면 null */
function resolveBase(rule: DeadlineRule, diagnosis: Diagnosis): string | null {
  switch (rule.base) {
    case 'closureDate':
    // 퇴직일은 별도 입력이 없으므로 폐업 예정일과 같다고 본다
    case 'retireDate':
      return diagnosis.closureDate || null
    case 'leaseEndDate':
      return diagnosis.isLeased ? diagnosis.leaseEndDate || null : null
  }
}

/** 규칙의 값. 진단 정보에서 읽는 값이 숫자가 아니면 null */
function resolveValue(rule: DeadlineRule, diagnosis: Diagnosis): number | null {
  if (typeof rule.value === 'number') return rule.value
  const raw = diagnosis[rule.value.fromDiagnosis]
  return Number.isFinite(raw) ? raw * rule.value.sign : null
}

/** 기준일이 속한 달의 다음 달 day일 (그 달에 없는 날이면 말일) */
function nextMonthDay(base: string, day: number): string {
  const firstOfNextMonth = addMonths(`${base.slice(0, 8)}01`, 1)
  const lastDay = Number(endOfMonth(firstOfNextMonth).slice(8))
  return `${firstOfNextMonth.slice(0, 8)}${String(Math.min(day, lastDay)).padStart(2, '0')}`
}

/** 기준일 다음 해 5월 day일 */
function nextYearMay(base: string, day: number): string {
  return `${Number(base.slice(0, 4)) + 1}-05-${String(day).padStart(2, '0')}`
}

/**
 * 규칙과 진단 정보로 마감일을 계산한다.
 * 기준일이나 값을 알 수 없으면 null (예: 임차 중이 아닌데 임대 만료일 기준인 규칙).
 */
export function calculateDeadline(
  rule: DeadlineRule,
  diagnosis: Diagnosis,
  holidays: ReadonlySet<string>,
): DeadlineResult | null {
  const base = resolveBase(rule, diagnosis)
  const value = resolveValue(rule, diagnosis)
  if (base === null || value === null) return null

  let originalDate: string
  switch (rule.kind) {
    case 'offsetDays':
      originalDate = addDays(base, value)
      break
    case 'offsetMonths':
      originalDate = addMonths(base, value)
      break
    case 'nextMonthDay':
      originalDate = nextMonthDay(base, value)
      break
    case 'nextYearMay':
      originalDate = nextYearMay(base, value)
      break
  }

  const date = adjustToBusinessDay(originalDate, rule.shift, holidays)
  return { date, originalDate, adjusted: date !== originalDate }
}
