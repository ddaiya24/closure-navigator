'use client'

import { CircleHelp } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import type { MoneyInput } from '@/lib/finance/types/finance'
import { formatInputNumber, parseMoneyInput } from '@/lib/finance/utils/format'

interface MoneyInputFieldProps {
  label: string
  hint?: string
  value: MoneyInput
  onChange: (value: MoneyInput) => void
  allowUnknown?: boolean
  tone?: 'gain' | 'loss' | 'neutral'
}

const toText = (v: MoneyInput) => (typeof v === 'number' ? formatInputNumber(v) : '')

export function MoneyInputField({ label, hint, value, onChange, allowUnknown = true, tone = 'neutral' }: MoneyInputFieldProps) {
  const id = useId()
  const [text, setText] = useState(() => toText(value))
  const [error, setError] = useState<string | null>(null)
  const isUnknown = value === 'unknown'

  // 외부에서 값이 바뀌면(데모 불러오기 등) 입력창 동기화
  useEffect(() => {
    const parsed = parseMoneyInput(text)
    const current = parsed.ok ? parsed.value : undefined
    if (value !== 'unknown' && current !== value) setText(toText(value))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  const handleChange = (raw: string) => {
    const result = parseMoneyInput(raw)
    if (!result.ok) {
      // 잘못된 입력은 반영하지 않고 이전 값 유지
      setError(result.error)
      return
    }
    setError(null)
    setText(result.value === null ? '' : formatInputNumber(result.value))
    onChange(result.value)
  }

  const toggleUnknown = () => {
    if (isUnknown) {
      onChange(null)
      setText('')
    } else {
      setError(null)
      onChange('unknown')
    }
  }

  const ring =
    tone === 'gain' ? 'focus-within:border-gain-500' : tone === 'loss' ? 'focus-within:border-loss-500' : 'focus-within:border-brand-500'

  return (
    <div>
      <div className="mb-1.5 flex items-end justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-medium text-ink-soft">
          {label}
        </label>
        {value === null && !error && <span className="text-[11px] text-ink-muted">미입력</span>}
      </div>
      <div className="flex gap-2">
        <div
          className={`flex min-w-0 flex-1 items-center rounded-xl border bg-card px-3.5 transition-colors ${
            error ? 'border-loss-500' : 'border-line'
          } ${isUnknown ? 'bg-caution-50' : ''} ${ring}`}
        >
          <input
            id={id}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            disabled={isUnknown}
            value={isUnknown ? '' : text}
            placeholder={isUnknown ? '미확정 — 계산에서 제외됨' : '금액 입력'}
            onChange={(e) => handleChange(e.target.value)}
            onBlur={() => setError(null)}
            aria-invalid={!!error}
            aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
            className="tabular h-11 min-w-0 flex-1 bg-transparent text-right text-[15px] font-medium text-ink outline-none placeholder:text-left placeholder:text-[13px] placeholder:font-normal placeholder:text-ink-muted disabled:cursor-not-allowed"
          />
          {!isUnknown && <span className="ml-1.5 text-sm text-ink-muted">원</span>}
        </div>
        {allowUnknown && (
          <button
            type="button"
            onClick={toggleUnknown}
            aria-pressed={isUnknown}
            title="금액을 아직 모르면 미확정으로 표시하세요"
            className={`flex h-11 shrink-0 items-center gap-1 rounded-xl border px-3 text-xs font-medium transition-colors ${
              isUnknown
                ? 'border-caution-500 bg-caution-50 text-caution-700'
                : 'border-line text-ink-muted hover:border-caution-500 hover:text-caution-700'
            }`}
          >
            <CircleHelp size={14} />
            미확정
          </button>
        )}
      </div>
      {error ? (
        <p id={`${id}-err`} role="alert" className="mt-1.5 text-xs text-loss-600">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-xs leading-relaxed text-ink-muted">
            {hint}
          </p>
        )
      )}
    </div>
  )
}
