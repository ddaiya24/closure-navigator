/**
 * 마감일 계산용 날짜 유틸 (순수 함수).
 * 날짜는 시간대 영향을 받지 않도록 "YYYY-MM-DD" 문자열로 주고받고,
 * 내부 계산은 UTC 기준으로 한다.
 */

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const MS_PER_DAY = 24 * 60 * 60 * 1000

function parse(date: string): Date {
  const match = DATE_PATTERN.exec(date)
  if (!match) throw new Error(`잘못된 날짜 형식입니다: ${date} (YYYY-MM-DD)`)
  const [y, m, d] = match.slice(1).map(Number)
  const result = new Date(Date.UTC(y, m - 1, d))
  if (result.getUTCMonth() !== m - 1 || result.getUTCDate() !== d) {
    throw new Error(`존재하지 않는 날짜입니다: ${date}`)
  }
  return result
}

function format(date: Date): string {
  return date.toISOString().slice(0, 10)
}

/** 날짜에 일수를 더한다. (음수 가능) */
export function addDays(date: string, days: number): string {
  const d = parse(date)
  d.setUTCDate(d.getUTCDate() + days)
  return format(d)
}

/** 해당 날짜가 속한 달의 말일을 반환한다. */
export function endOfMonth(date: string): string {
  const d = parse(date)
  return format(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)))
}

/**
 * 월 단위로 더한다. 결과 달에 같은 일자가 없으면 그 달 말일로 맞춘다.
 * 예: 2026-01-31 + 1개월 → 2026-02-28
 */
export function addMonths(date: string, months: number): string {
  const d = parse(date)
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1))
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  target.setUTCDate(Math.min(d.getUTCDate(), lastDay))
  return format(target)
}

/** from에서 to까지 남은 일수. to가 과거면 음수. */
export function daysBetween(from: string, to: string): number {
  return Math.round((parse(to).getTime() - parse(from).getTime()) / MS_PER_DAY)
}

/** 사용자 기기 시간대 기준 오늘 날짜 (YYYY-MM-DD) */
export function todayString(now: Date = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
