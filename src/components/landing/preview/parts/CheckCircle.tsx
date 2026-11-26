import s from '../preview.module.css'

/**
 * 할 일 체크 원 (미리보기 축소판). 체크되면 초록으로 차오르고 흰 체크 표시가 그려진다.
 * 상태는 부모의 data-checked로 받는다 (TaskRow가 붙인다).
 */
export function CheckCircle({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" aria-hidden="true" focusable="false" className="shrink-0">
      <circle className={s.checkCircle} cx="9" cy="9" r="8.25" strokeWidth="1.5" />
      <path
        className={s.checkMark}
        d="M5.5 9.25 7.9 11.5 12.5 6.75"
        fill="none"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
