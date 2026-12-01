/**
 * 대시보드 화면 글자 형식 (순수 함수). 날짜는 'YYYY-MM-DD' 문자열로 받는다 (시간대 영향 없이 UTC로 요일 계산).
 */

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const

function parts(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  return { y, m, d, weekday: WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] }
}

/** '2027년 2월 28일 (일)' */
export function formatFullDate(date: string): string {
  const { y, m, d, weekday } = parts(date)
  return `${y}년 ${m}월 ${d}일 (${weekday})`
}

/** '11월 30일 (월)'. 올해(today의 해)가 아니면 '2027년 1월 14일 (목)' */
export function formatShortDate(date: string, today: string): string {
  const { y, m, d, weekday } = parts(date)
  const sameYear = y === Number(today.slice(0, 4))
  return `${sameYear ? '' : `${y}년 `}${m}월 ${d}일 (${weekday})`
}

/** 남은 일수 → 'D-15' / 'D-day' / 'D+3' */
export function dDayText(daysLeft: number): string {
  if (daysLeft === 0) return 'D-day'
  return daysLeft > 0 ? `D-${daysLeft}` : `D+${-daysLeft}`
}

/** 5800000 → '5,800,000원' (음수는 '−5,800,000원') */
export function formatWon(amount: number): string {
  const sign = amount < 0 ? '−' : ''
  return `${sign}${Math.abs(Math.round(amount)).toLocaleString('ko-KR')}원`
}

/**
 * 지원금처럼 큰 금액을 만 원 단위로: 7000000 → '700만 원', 12500000 → '1,250만 원'.
 * 만 원으로 나누어떨어지지 않으면 원 단위 그대로 ('1,234,567원').
 */
export function formatManwon(amount: number): string {
  if (amount % 10_000 !== 0) return formatWon(amount)
  return `${(amount / 10_000).toLocaleString('ko-KR')}만 원`
}

/**
 * 글 작성 시각 → '방금 전' / '12분 전' / '2시간 전' / '어제' / '3일 전' / '11월 2일'.
 * 날짜 경계는 한국 시간 기준이 아니라 경과 시간으로 센다 (24~48시간 전 = 어제).
 */
export function formatRelativeTime(iso: string, now: Date): string {
  const then = new Date(iso)
  const minutes = Math.floor((now.getTime() - then.getTime()) / 60_000)
  if (!Number.isFinite(minutes)) return ''
  if (minutes < 1) return '방금 전'
  if (minutes < 60) return `${minutes}분 전`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}시간 전`
  const days = Math.floor(hours / 24)
  if (days === 1) return '어제'
  if (days < 7) return `${days}일 전`
  return `${then.getMonth() + 1}월 ${then.getDate()}일`
}
