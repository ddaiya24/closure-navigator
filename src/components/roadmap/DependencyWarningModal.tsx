import type { RoadmapItem } from '@/lib/roadmap/data/types'
import { Modal } from './Modal'

interface DependencyWarningModalProps {
  item: RoadmapItem
  message: string
  blockers: readonly RoadmapItem[]
  /** '먼저 할 항목 보기': 첫 번째 선행 항목의 상세를 연다 */
  onShowBlocker: (itemId: string) => void
  /** '그래도 완료 처리' */
  onConfirm: () => void
  /** 닫기 (Esc, 바깥 클릭 포함) — 상태를 바꾸지 않는다 */
  onClose: () => void
  /** 닫히는 중 (0.2초 닫힘 효과) */
  exiting?: boolean
}

export function DependencyWarningModal({ item, message, blockers, onShowBlocker, onConfirm, onClose, exiting }: DependencyWarningModalProps) {
  const titleId = `rm-warning-title-${item.id}`
  return (
    <Modal labelledBy={titleId} variant="dialog" onClose={onClose} exiting={exiting}>
      <div className="rm-warning">
        <h2 id={titleId} className="rm-warning__title">
          먼저 할 일이 남아 있어요
        </h2>
        <p className="rm-warning__message">{message}</p>
        <div>
          <p className="rm-label">아직 끝나지 않은 일</p>
          <ul className="rm-warning__list">
            {blockers.map((blocker) => (
              <li key={blocker.id}>{blocker.title}</li>
            ))}
          </ul>
        </div>
        <p className="rm-muted">‘{item.title}’을(를) 완료로 표시해도 될지 확인해 주세요.</p>
        <div className="rm-warning__actions">
          <button type="button" className="rm-button" onClick={() => onShowBlocker(blockers[0].id)}>
            먼저 할 항목 보기
          </button>
          <button type="button" className="rm-button rm-button--secondary" onClick={onConfirm}>
            그래도 완료 처리
          </button>
        </div>
      </div>
    </Modal>
  )
}
