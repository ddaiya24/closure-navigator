import { useState, type FormEvent } from 'react'
import { formatLongDate } from '@/lib/roadmap/logic/format'

interface ClosureDateEditorProps {
  closureDate: string
  /** 새 폐업 예정일 (YYYY-MM-DD) */
  onChange: (date: string) => void
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/**
 * 머리글 한 줄 안의 폐업 예정일과 [변경] (2026-11-30 디자인 개편: 큰 카드 → 머리글 안 글자).
 * 바꾸면 모든 마감일이 다시 계산된다. 입력칸 id(rm-closure-date)와 버튼 이름(변경·저장)은 e2e 테스트가 쓴다.
 */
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
      <span className="rm-closure">
        폐업 예정일 <span className="rm-closure__date">{formatLongDate(closureDate)}</span>
        <button type="button" className="rm-closure__edit" onClick={startEdit}>
          변경
        </button>
      </span>
    )
  }

  return (
    <form className="rm-closure rm-closure--editing" onSubmit={submit}>
      <label htmlFor="rm-closure-date">폐업 예정일</label>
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
      <span id="rm-closure-help" className={error ? 'rm-closure__error' : 'rm-closure__help'}>
        {error ?? '날짜를 바꾸면 모든 마감일이 다시 계산돼요.'}
      </span>
    </form>
  )
}
