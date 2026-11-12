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

/** '2027-02-12' → '2월 12일 (금)' */
export function formatShortDate(date: string): string {
  const { m, d, weekday } = parts(date)
  return `${m}월 ${d}일 (${weekday})`
}

/** 남은 일수 → 'D-3' / 'D-day' / 'D+2' */
export function formatDday(daysLeft: number): string {
  if (daysLeft === 0) return 'D-day'
  return daysLeft > 0 ? `D-${daysLeft}` : `D+${-daysLeft}`
}
