import { useState, type FormEvent } from 'react'
import { formatLongDate } from '@/lib/roadmap/logic/format'

interface ClosureDateEditorProps {
  closureDate: string
  /** 새 폐업 예정일 (YYYY-MM-DD) */
  onChange: (date: string) => void
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function ClosureDateEditor({ closureDate, onChange }: ClosureDateEditorProps) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(closureDate)
  const [error, setError] = useState<string | null>(null)

  const startEdit = () => {
    setValue(closureDate)
    setError(null)
    setEditing(true)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!DATE_PATTERN.test(value)) {
      setError('날짜를 선택해 주세요.')
      return
    }
    if (value !== closureDate) onChange(value)
    setEditing(false)
  }

  if (!editing) {
    return (
      <div className="rm-closure">
        <p className="rm-label">폐업 예정일</p>
        <div className="rm-closure__row">
          <p className="rm-summary__date">{formatLongDate(closureDate)}</p>
          <button type="button" className="rm-small-button" onClick={startEdit}>
            변경
          </button>
        </div>
      </div>
    )
  }

  return (
    <form className="rm-closure" onSubmit={submit}>
      <label className="rm-label" htmlFor="rm-closure-date">
        폐업 예정일
      </label>
      <div className="rm-closure__row">
        <input
          id="rm-closure-date"
          className="rm-date-input"
          type="date"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          aria-invalid={error !== null}
          aria-describedby="rm-closure-help"
          autoFocus
        />
        <button type="submit" className="rm-small-button rm-small-button--primary">
          저장
        </button>
        <button type="button" className="rm-small-button" onClick={() => setEditing(false)}>
          취소
        </button>
      </div>
      <p id="rm-closure-help" className={error ? 'rm-closure__error' : 'rm-muted'}>
        {error ?? '날짜를 바꾸면 모든 마감일이 다시 계산돼요.'}
      </p>
    </form>
  )
}
