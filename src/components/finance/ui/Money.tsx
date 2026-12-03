import type { DisplayUnit } from '@/lib/finance/types/finance'
import { formatMoney, formatSignedMoney } from '@/lib/finance/utils/format'
import { CountUp } from '@/components/shared/motion'

/**
 * 금액 표시 (천 단위 구분, 원/만원, 고정폭 숫자).
 * countKey를 주면 0(또는 이전 값)에서 새 값으로 올라가며 바뀐다 (2026-12-03, 공용 카운트업 · 동작 줄이기면 바로 최종 값)
 */
export function Money({
  value,
  unit,
  signed = false,
  className = '',
  countKey,
}: {
  value: number
  unit: DisplayUnit
  signed?: boolean
  className?: string
  countKey?: string
}) {
  const format = (n: number) => (signed ? formatSignedMoney(n, unit) : formatMoney(n, unit))
  return (
    <span className={`tabular ${className}`}>{countKey ? <CountUp value={value} countKey={countKey} format={format} /> : format(value)}</span>
  )
}
