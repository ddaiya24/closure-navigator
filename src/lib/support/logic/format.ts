/**
 * 지원제도 화면 표시용 문구 (순수 함수).
 * 실행 환경(서버·브라우저)마다 결과가 달라질 수 있는 toLocaleString 대신 직접 만든다 (hydration 불일치 방지).
 */

/** 1234567 → '1,234,567' */
export function groupDigits(n: number): string {
  const [int, frac] = String(Math.abs(n)).split('.')
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `${n < 0 ? '-' : ''}${grouped}${frac ? `.${frac}` : ''}`
}

/**
 * 원 단위 금액을 읽기 쉬운 문구로.
 * 6000000 → '600만 원', 20000000 → '2,000만 원', 300000000 → '3억 원', 120000000 → '1억 2,000만 원',
 * 12500 → '12,500원'
 */
export function formatWon(amount: number): string {
  if (amount <= 0 || amount % 10_000 !== 0) return `${groupDigits(amount)}원`
  const eok = Math.floor(amount / 100_000_000)
  const man = (amount % 100_000_000) / 10_000
  const parts = [eok > 0 && `${groupDigits(eok)}억`, man > 0 && `${groupDigits(man)}만`].filter(Boolean)
  return `${parts.join(' ')} 원`
}

/** '2026-11-18' → '2026년 11월 18일' */
export function formatKoreanDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  return `${y}년 ${m}월 ${d}일`
}

/** 마지막 글자에 받침이 있으면 true (한글이 아니면 false) */
export function hasBatchim(word: string): boolean {
  const code = word.trim().charCodeAt(word.trim().length - 1) - 0xac00
  if (code < 0 || code > 11171) return false
  return code % 28 !== 0
}

/** '을/를' 붙이기: '연 매출' → '연 매출을', '가입 여부' → '가입 여부를' */
export function withEulReul(word: string): string {
  return `${word}${hasBatchim(word) ? '을' : '를'}`
}
