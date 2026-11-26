import s from '../preview.module.css'
import { CheckCircle } from './CheckCircle'
import { DateStamp } from './DateStamp'

interface TaskRowProps {
  name: string
  agency: string
  deadlineLabel: string
  today?: boolean
  checked: boolean
  stamped: boolean
}

/** 할 일 한 줄 (미리보기 축소판): 체크 원 + 이름·담당 기관 태그 + 오른쪽 날짜 도장 */
export function TaskRow({ name, agency, deadlineLabel, today, checked, stamped }: TaskRowProps) {
  return (
    <li className="flex items-center gap-2.5 px-3 py-2.5" data-checked={checked ? 'true' : 'false'}>
      <CheckCircle size={18} />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <span className={`${s.taskName} w-full truncate text-[12.5px] leading-[17px] font-medium`}>{name}</span>
        <span className="rounded-[4px] bg-raised px-1.5 py-px text-[10px] leading-[14px] text-ink-soft">{agency}</span>
      </div>
      <DateStamp label={deadlineLabel} today={today} stamped={stamped} />
    </li>
  )
}
