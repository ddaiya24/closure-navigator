import { ITEM_STATUSES, ITEM_STATUS_LABELS, type ItemStatus } from '@/lib/roadmap/logic/progress'

interface StatusSelectProps {
  id: string
  /** 화면 읽기 프로그램용 이름 (예: '자금 정리하기 진행 상태') */
  label: string
  value: ItemStatus
  onChange: (status: ItemStatus) => void
}

export function StatusSelect({ id, label, value, onChange }: StatusSelectProps) {
  return (
    <select
      id={id}
      className={`rm-status rm-status--${value}`}
      value={value}
      onChange={(event) => onChange(event.target.value as ItemStatus)}
      aria-label={label}
    >
      {ITEM_STATUSES.map((status) => (
        <option key={status} value={status}>
          {ITEM_STATUS_LABELS[status]}
        </option>
      ))}
    </select>
  )
}
