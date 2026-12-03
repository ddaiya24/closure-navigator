import type { Stage } from '@/lib/roadmap/data/types'
import { formatDday, formatShortDate } from '@/lib/roadmap/logic/format'
import { overdueLevel, type DeadlineEntry } from '@/lib/roadmap/logic/stats'
import { Modal } from './Modal'

interface OverdueListModalProps {
  entries: readonly DeadlineEntry[]
  stages: ReadonlyMap<string, Stage>
  today: string
  onOpenItem: (itemId: string) => void
  onClose: () => void
  /** 닫히는 중 (0.2초 닫힘 효과) */
  exiting?: boolean
}

/** 일정 변경으로 마감이 지난 항목만 모아 보여준다 */
export function OverdueListModal({ entries, stages, today, onOpenItem, onClose, exiting }: OverdueListModalProps) {
  return (
    <Modal labelledBy="rm-overdue-title" variant="dialog" onClose={onClose} exiting={exiting}>
      <div className="rm-overdue">
        <header className="rm-overdue__head">
          <h2 id="rm-overdue-title" className="rm-warning__title">
            일정이 바뀌어 마감이 지난 항목 {entries.length}개
          </h2>
          <button type="button" className="rm-icon-button" onClick={onClose} aria-label="닫기">
            ✕
          </button>
        </header>
        <p className="rm-muted">항목을 눌러 할 일을 확인하고, 끝냈거나 해당 없으면 상태를 바꿔 주세요.</p>
        <ul className="rm-overdue__list">
          {entries.map(({ item, deadline, daysLeft }) => (
            <li key={item.id}>
              <button type="button" className="rm-overdue__item" onClick={() => onOpenItem(item.id)}>
                <span className="rm-overdue__name">
                  <span className="rm-overdue__stage">{stages.get(item.stageId)?.title}</span>
                  {item.title}
                </span>
                <span className="rm-overdue__when">
                  {formatShortDate(deadline.date, today)} <span className={`rm-dday ${overdueLevel(item) === 'required' ? 'rm-dday--overdue' : 'rm-dday--late'}`}>
                    {formatDday(daysLeft)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  )
}
