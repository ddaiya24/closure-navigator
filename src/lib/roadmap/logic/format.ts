/**
 * 화면 표시용 문구 만들기 (순수 함수).
 */

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

function parts(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
  return { y, m, d, weekday }
}

/** '2027-02-12' → '2027년 2월 12일 (금)' */
export function formatLongDate(date: string): string {
  const { y, m, d, weekday } = parts(date)
  return `${y}년 ${m}월 ${d}일 (${weekday})`
}

/**
 * 짧은 날짜. 올해 날짜는 연도를 빼고, 올해가 아니면 연도를 붙인다.
 * today('2026-11-12') 기준: '2026-12-25' → '12월 25일 (금)', '2027-05-31' → '2027년 5월 31일 (월)'
 */
export function formatShortDate(date: string, today: string): string {
  const { y, m, d, weekday } = parts(date)
  const sameYear = date.slice(0, 4) === today.slice(0, 4)
  return sameYear ? `${m}월 ${d}일 (${weekday})` : `${y}년 ${m}월 ${d}일 (${weekday})`
}

/** 남은 일수 → 'D-3' / 'D-day' / 'D+2' */
export function formatDday(daysLeft: number): string {
  if (daysLeft === 0) return 'D-day'
  return daysLeft > 0 ? `D-${daysLeft}` : `D+${-daysLeft}`
}

/**
 * 타임라인용 짧은 날짜 (2026-11-30). 올해는 '11.30', 올해가 아니면 '2028.5.31'.
 * today 기준 같은 해인지 본다.
 */
export function formatDotDate(date: string, today: string): string {
  const { y, m, d } = parts(date)
  return date.slice(0, 4) === today.slice(0, 4) ? `${m}.${d}` : `${y}.${m}.${d}`
}
