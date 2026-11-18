/**
 * 신고기한 휴일 보정.
 *
 * 국세기본법상 신고기한이 공휴일·토요일·일요일·근로자의 날에 해당하면 그 다음 날이 기한이 된다.
 * (근거: 국세기본법 제5조 — 최종 해석은 공식 자료 확인)
 *
 * 이 모듈은 '확실히 계산 가능한' 날만 기본 반영한다.
 * - 토요일·일요일
 * - 양력 고정 공휴일 (신정, 삼일절, 근로자의 날, 어린이날, 현충일, 광복절, 개천절, 한글날, 성탄절)
 *
 * 음력 공휴일(설날·추석·부처님오신날), 대체공휴일, 선거일·임시공휴일은 연도마다 달라지므로
 * 검증된 데이터를 extraHolidays로 주입해야만 반영된다. 임의로 생성하지 않는다.
 */

const FIXED_HOLIDAYS_MMDD = new Set([
  '01-01',
  '03-01',
  '05-01',
  '05-05',
  '06-06',
  '08-15',
  '10-03',
  '10-09',
  '12-25',
])

export function toISODate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function parseISODate(iso: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!m) return null
  const year = Number(m[1])
  const month = Number(m[2])
  const day = Number(m[3])
  const d = new Date(Date.UTC(year, month - 1, day))
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null
  return { year, month, day }
}

function addDays(iso: string, days: number): string {
  const { year, month, day } = parseISODate(iso)!
  const d = new Date(Date.UTC(year, month - 1, day + days))
  return toISODate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate())
}

export type NonBusinessReason = 'saturday' | 'sunday' | 'holiday' | null

export function nonBusinessReason(iso: string, extraHolidays: readonly string[] = []): NonBusinessReason {
  const { year, month, day } = parseISODate(iso)!
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  if (weekday === 6) return 'saturday'
  if (weekday === 0) return 'sunday'
  if (FIXED_HOLIDAYS_MMDD.has(iso.slice(5)) || extraHolidays.includes(iso)) return 'holiday'
  return null
}

export interface HolidayAdjustment {
  date: string
  shifted: boolean
  /** 건너뛴 날짜 목록 */
  skipped: string[]
}

/** 기한이 휴일이면 다음 영업일로 미룬다 */
export function adjustForHolidays(iso: string, extraHolidays: readonly string[] = []): HolidayAdjustment {
  let date = iso
  const skipped: string[] = []
  // 연휴가 아무리 길어도 2주를 넘지 않으므로 안전장치
  for (let i = 0; i < 14 && nonBusinessReason(date, extraHolidays) !== null; i++) {
    skipped.push(date)
    date = addDays(date, 1)
  }
  return { date, shifted: skipped.length > 0, skipped }
}
