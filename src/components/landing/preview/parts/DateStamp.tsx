import s from '../preview.module.css'

/**
 * 날짜 도장: 앱 공통 .date-stamp 클래스를 그대로 쓴다 (오늘 마감은 date-stamp--today).
 * stamped가 false면 자리만 차지하고 숨어 있다가, true가 되면 찍히듯 나타난다.
 */
export function DateStamp({ label, today, stamped }: { label: string; today?: boolean; stamped: boolean }) {
  return (
    <span
      className={`${s.stamp} date-stamp ${today ? 'date-stamp--today' : ''}`}
      data-stamped={stamped ? 'true' : 'false'}
    >
      {label}
    </span>
  )
}
