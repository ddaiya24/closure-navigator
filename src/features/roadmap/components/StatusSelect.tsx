import { ITEM_STATUSES, ITEM_STATUS_LABELS, type ItemStatus } from '../logic/progress'

interface StatusSelectProps {
  id: string
  value: ItemStatus
  onChange: (status: ItemStatus) => void
}

export function StatusSelect({ id, value, onChange }: StatusSelectProps) {
  return (
    <select
      id={id}
      className={`rm-status rm-status--${value}`}
      value={value}
      onChange={(event) => onChange(event.target.value as ItemStatus)}
      aria-label="진행 상태"
    >
      {ITEM_STATUSES.map((status) => (
        <option key={status} value={status}>
          {ITEM_STATUS_LABELS[status]}
        </option>
      ))}
    </select>
  )
}
