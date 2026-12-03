import { Check, Minus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { ItemStatus } from '@/lib/roadmap/logic/progress'
import { checkboxMark, nextCheckboxStatus } from '@/lib/roadmap/logic/quickStatus'

interface StatusCheckboxProps {
  /** 항목 제목 (화면 읽기용 이름 '○○ 완료 표시'에 쓴다) */
  title: string
  status: ItemStatus
  /** 바꿀 상태. 완료로 바꿀 때 순서 경고는 부르는 쪽(requestStatus)이 띄운다 */
  onChange: (status: ItemStatus) => void
}

/**
 * 할 일 줄 왼쪽의 큰 원형 체크박스 (2026-11-30).
 * 누르면 완료, 다시 누르면 미완료. 진행 중은 반쯤 찬 원, 해당 없음은 회색 대시.
 * 진짜 <input type="checkbox">를 투명하게 덮어 써서 Tab 이동·Space 체크·화면 읽기가 브라우저 기본으로 된다.
 * 진행 중은 indeterminate(일부 체크됨)로 알린다.
 */
export function StatusCheckbox({ title, status, onChange }: StatusCheckboxProps) {
  const ref = useRef<HTMLInputElement>(null)
  const mark = checkboxMark(status)
  // 사용자가 직접 눌러 완료가 되면 체크 표시가 살짝 튀어 오른다 (처음 그릴 때·다른 곳에서 바꿀 때는 그대로)
  const [touched, setTouched] = useState(false)
  const pop = touched && status === 'done'

  useEffect(() => {
    // indeterminate는 HTML 속성이 없어 DOM 값으로만 정할 수 있다
    if (ref.current) ref.current.indeterminate = status === 'doing'
  }, [status])

  return (
    <span className={`rm-check rm-check--${mark}`}>
      <input
        ref={ref}
        type="checkbox"
        className="rm-check__input"
        checked={status === 'done'}
        onChange={() => {
          setTouched(true)
          onChange(nextCheckboxStatus(status))
        }}
        aria-label={`${title} 완료 표시`}
      />
      <span className={`rm-check__box ${pop ? 'motion-pop' : ''}`} aria-hidden="true">
        {mark === 'checked' && <Check size={18} strokeWidth={2.5} />}
        {mark === 'dash' && <Minus size={18} strokeWidth={2.5} />}
      </span>
    </span>
  )
}
