import type { DisplayUnit } from '../types/finance'

/** 입력 가능한 최대 금액: 1조 원 */
export const MAX_AMOUNT = 1_000_000_000_000

const wonFormatter = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 0 })
const manwonFormatter = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1 })

export function formatMoney(value: number, unit: DisplayUnit = 'won'): string {
  if (unit === 'manwon') return `${manwonFormatter.format(value / 10_000)}만원`
  return `${wonFormatter.format(value)}원`
}

/** 차이 표시용: +1,000원 / −1,000원 */
export function formatSignedMoney(value: number, unit: DisplayUnit = 'won'): string {
  if (value === 0) return formatMoney(0, unit)
  const sign = value > 0 ? '+' : '−'
  return `${sign}${formatMoney(Math.abs(value), unit)}`
}

/** 입력창에 표시할 콤마 포함 숫자 문자열 */
export function formatInputNumber(value: number): string {
  return wonFormatter.format(value)
}

export type ParseResult = { ok: true; value: number | null } | { ok: false; error: string }

/**
 * 금액 입력 문자열 검증·변환.
 * - 빈 문자열 → null (미입력)
 * - 콤마·공백 허용, 음수·소수·문자 불허
 */
export function parseMoneyInput(raw: string): ParseResult {
  const cleaned = raw.replace(/[,\s원]/g, '')
  if (cleaned === '') return { ok: true, value: null }
  if (cleaned.startsWith('-')) return { ok: false, error: '음수는 입력할 수 없습니다' }
  if (!/^\d+$/.test(cleaned)) return { ok: false, error: '숫자만 입력해 주세요' }
  const value = Number(cleaned)
  if (!Number.isSafeInteger(value) || value > MAX_AMOUNT) {
    return { ok: false, error: '1조 원 이하로 입력해 주세요' }
  }
  return { ok: true, value }
}

export function formatDateKo(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const weekday = ['일', '월', '화', '수', '목', '금', '토'][new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
  return `${y}년 ${m}월 ${d}일 (${weekday})`
}

/** 차트 축용 축약 표기: 1.2억 / 3,500만 */
export function formatCompact(value: number): string {
  const abs = Math.abs(value)
  const sign = value < 0 ? '−' : ''
  if (abs >= 100_000_000) return `${sign}${manwonFormatter.format(abs / 100_000_000)}억`
  if (abs >= 10_000) return `${sign}${wonFormatter.format(Math.round(abs / 10_000))}만`
  return `${sign}${wonFormatter.format(abs)}`
}
