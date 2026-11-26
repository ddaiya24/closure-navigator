import { ArrowRight } from 'lucide-react'

interface ScheduleChangeNoticeProps {
  count: number
  onShow: () => void
  onDismiss: () => void
}

export function ScheduleChangeNotice({ count, onShow, onDismiss }: ScheduleChangeNoticeProps) {
  return (
    <div className="rm-notice" role="status">
      <button type="button" className="rm-notice__main" onClick={onShow}>
        <span className="rm-notice__text">일정이 바뀌어서 마감이 지난 항목이 {count}개 있어요</span>
        <span className="rm-notice__action">
          모아 보기
          <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" style={{ display: 'inline-block', verticalAlign: '-2px', marginLeft: 4 }} />
        </span>
      </button>
      <button type="button" className="rm-icon-button rm-notice__close" onClick={onDismiss} aria-label="알림 닫기">
        ✕
      </button>
    </div>
  )
}
