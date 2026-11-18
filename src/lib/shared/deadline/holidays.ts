import holidaysJson from './holidays.json'

/**
 * 공휴일 목록 (공용). 공휴일은 반드시 getHolidays()로 읽는다.
 *
 * 데이터 출처 (연도 단위로 고른다)
 * 1. holidays.json — 한국천문연구원 특일 정보 API로 받은 값 (scripts/fetch-holidays.mjs로 갱신)
 *    JSON에 있는 연도는 JSON만 쓴다. 기본 목록과 섞지 않는다.
 * 2. 아래 기본 목록 — JSON이 없거나 비어 있거나, JSON에 없는 연도일 때 쓴다.
 *    2026-11-12에 API로 받은 2026~2027년 데이터와 맞춰 둔 값이다.
 *
 * 노동절(5월 1일, 옛 근로자의 날)은 2026년부터 API에 공휴일로 들어 있다. 그 전 연도 데이터에는
 * 없을 수 있는데, 국세기본법상 신고기한 연장 사유라서 빠져 있으면 채워 넣는다.
 * 두 출처 모두에 없는 연도는 주말만 영업일 계산에 반영된다.
 */

const LABOR_DAY = '05-01'

const DEFAULT_HOLIDAYS: Record<string, string> = {
  // 2026
  '2026-01-01': '신정',
  '2026-02-16': '설날 연휴',
  '2026-02-17': '설날',
  '2026-02-18': '설날 연휴',
  '2026-03-01': '삼일절',
  '2026-03-02': '대체공휴일(삼일절)',
  '2026-05-01': '노동절',
  '2026-05-05': '어린이날',
  '2026-05-24': '부처님오신날',
  '2026-05-25': '대체공휴일(부처님오신날)',
  '2026-06-03': '전국동시지방선거',
  '2026-06-06': '현충일',
  '2026-07-17': '제헌절',
  '2026-08-15': '광복절',
  '2026-08-17': '대체공휴일(광복절)',
  '2026-09-24': '추석 연휴',
  '2026-09-25': '추석',
  '2026-09-26': '추석 연휴',
  '2026-10-03': '개천절',
  '2026-10-05': '대체공휴일(개천절)',
  '2026-10-09': '한글날',
  '2026-12-25': '성탄절',
  // 2027
  '2027-01-01': '신정',
  '2027-02-06': '설날 연휴',
  '2027-02-07': '설날',
  '2027-02-08': '설날 연휴',
  '2027-02-09': '대체공휴일(설날)',
  '2027-03-01': '삼일절',
  '2027-05-01': '노동절',
  '2027-05-03': '대체공휴일(노동절)',
  '2027-05-05': '어린이날',
  '2027-05-13': '부처님오신날',
  '2027-06-06': '현충일',
  '2027-07-17': '제헌절',
  '2027-07-19': '대체공휴일(제헌절)',
  '2027-08-15': '광복절',
  '2027-08-16': '대체공휴일(광복절)',
  '2027-09-14': '추석 연휴',
  '2027-09-15': '추석',
  '2027-09-16': '추석 연휴',
  '2027-10-03': '개천절',
  '2027-10-04': '대체공휴일(개천절)',
  '2027-10-09': '한글날',
  '2027-10-11': '대체공휴일(한글날)',
  '2027-12-25': '성탄절',
  '2027-12-27': '대체공휴일(성탄절)',
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/**
 * API 날짜 목록과 기본 목록을 연도 단위로 합친다.
 * API 데이터에는 이름이 없어서 기본 목록의 이름을 빌리고, 없으면 '공휴일'로 둔다.
 */
export function mergeHolidaySources(
  apiDates: unknown,
  defaults: Readonly<Record<string, string>> = DEFAULT_HOLIDAYS,
): Record<string, string> {
  const dates = Array.isArray(apiDates) ? apiDates.filter((d): d is string => typeof d === 'string' && DATE_PATTERN.test(d)) : []
  if (dates.length === 0) return { ...defaults }

  const apiYears = new Set(dates.map((d) => d.slice(0, 4)))
  const merged: Record<string, string> = {}
  for (const [date, name] of Object.entries(defaults)) {
    if (!apiYears.has(date.slice(0, 4))) merged[date] = name
  }
  for (const date of dates) merged[date] = defaults[date] ?? '공휴일'
  for (const year of apiYears) merged[`${year}-${LABOR_DAY}`] ??= '노동절'
  return merged
}

const INITIAL_HOLIDAYS = mergeHolidaySources(holidaysJson)

let holidayNames: Readonly<Record<string, string>> = INITIAL_HOLIDAYS
let holidaySet: ReadonlySet<string> = new Set(Object.keys(INITIAL_HOLIDAYS))

/** 공휴일 날짜 목록 (YYYY-MM-DD). calculateDeadline의 holidays 인자로 넘긴다. */
export function getHolidays(): ReadonlySet<string> {
  return holidaySet
}

/** 공휴일 이름. 공휴일이 아니면 null */
export function getHolidayName(date: string): string | null {
  return holidayNames[date] ?? null
}

/**
 * 공휴일 목록을 통째로 교체한다. (테스트용)
 * 인자를 주지 않으면 처음 상태(holidays.json + 기본 목록)로 되돌린다.
 */
export function setHolidays(names: Readonly<Record<string, string>> = INITIAL_HOLIDAYS): void {
  holidayNames = names
  holidaySet = new Set(Object.keys(names))
}
