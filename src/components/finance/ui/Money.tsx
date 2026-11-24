import type { DisplayUnit } from '@/lib/finance/types/finance'
import { formatMoney, formatSignedMoney } from '@/lib/finance/utils/format'

/** 금액 표시 (천 단위 구분, 원/만원) */
export function Money({ value, unit, signed = false, className = '' }: { value: number; unit: DisplayUnit; signed?: boolean; className?: string }) {
  return <span className={`tabular ${className}`}>{signed ? formatSignedMoney(value, unit) : formatMoney(value, unit)}</span>
}
