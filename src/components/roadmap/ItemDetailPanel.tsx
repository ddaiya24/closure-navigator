import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import type { RoadmapItem, Stage } from '@/lib/roadmap/data/types'
import type { ItemDeadline } from './hooks/useRoadmapView'
import { formatDday, formatLongDate, formatShortDate } from '@/lib/roadmap/logic/format'
import { getLinkedFeatureTarget } from '@/lib/roadmap/logic/linkedFeature'
import { isInternalUrl } from '@/lib/roadmap/logic/relatedLinks'
import { ITEM_STATUS_LABELS, type ItemStatus } from '@/lib/roadmap/logic/progress'
import { overdueLevel } from '@/lib/roadmap/logic/stats'
import { Modal } from './Modal'
import { StatusSelect } from './StatusSelect'

interface ItemDetailPanelProps {
  item: RoadmapItem
  stage: Stage | undefined
  deadline: ItemDeadline | undefined
  status: ItemStatus
  overdue: boolean
  /** 오늘 (YYYY-MM-DD) — 올해가 아닌 날짜에 연도를 붙이는 데 쓴다 */
  today: string
  checked: readonly string[]
  /** 먼저 끝내야 할 항목과 그 상태 */
  prerequisites: readonly { item: RoadmapItem; status: ItemStatus }[]
  onChangeStatus: (status: ItemStatus) => void
  onToggleCheck: (text: string) => void
  onOpenItem: (itemId: string) => void
  /** 다른 기능으로 이동. 없으면 '아직 연결되지 않은 기능' 안내를 보여준다 */
  onNavigate?: (path: string) => void
  onClose: () => void
  /** 닫히는 중 (0.2초 닫힘 효과) */
  exiting?: boolean
}

export function ItemDetailPanel({
  item,
  stage,
  deadline,
  status,
  overdue,
  today,
  checked,
  prerequisites,
  onChangeStatus,
  onToggleCheck,
  onOpenItem,
  onNavigate,
  onClose,
  exiting,
}: ItemDetailPanelProps) {
  const [notConnected, setNotConnected] = useState(false)
  const level = overdue ? overdueLevel(item) : null
  const target = item.linkedFeature ? getLinkedFeatureTarget(item.linkedFeature) : null
  const titleId = `rm-detail-title-${item.id}`
  const { detail } = item
  const checkedCount = detail.checklist.filter((text) => checked.includes(text)).length

  return (
    <Modal labelledBy={titleId} variant="panel" onClose={onClose} exiting={exiting}>
      <header className="rm-detail__head">
        <div>
          {stage && <p className="rm-detail__stage">{stage.order}단계 · {stage.title}</p>}
          <h2 id={titleId} className="rm-detail__title">
            {item.title}
          </h2>
        </div>
        <button type="button" className="rm-icon-button" onClick={onClose} aria-label="닫기">
          ✕
        </button>
      </header>

      <div className="rm-detail__body">
        <p className="rm-detail__summary">{item.summary}</p>

        <div className={`rm-detail__deadline ${level ? `rm-detail__deadline--${level === 'required' ? 'overdue' : 'late'}` : ''}`}>
          {deadline ? (
            <>
              <span className="rm-label">{item.deadlineRule?.recommended ? '권장 시점' : '마감일'}</span>
              <span className="rm-detail__date">{formatLongDate(deadline.deadline.date)}</span>
              {status !== 'done' && status !== 'skipped' && (
                <span className={`rm-dday ${level ? `rm-dday--${level === 'required' ? 'overdue' : 'late'}` : ''}`}>
                  {formatDday(deadline.daysLeft)}
                </span>
              )}
              {level === 'recommended' && (
                <p className="rm-muted rm-detail__note">권장 시점은 지났지만 지금 해도 괜찮아요. 되도록 서둘러 주세요.</p>
              )}
              {deadline.deadline.adjusted && (
                <p className="rm-muted rm-detail__note">
                  원래 날짜 {formatShortDate(deadline.deadline.originalDate, today)}가 주말·공휴일이라{' '}
                  {item.deadlineRule?.shift === 'backward' ? '앞당겼어요' : '미뤘어요'}.
                </p>
              )}
            </>
          ) : (
            <span className="rm-muted">정해진 기한이 없어요.</span>
          )}
        </div>

        <div className="rm-detail__status">
          <label className="rm-label" htmlFor={`rm-detail-status-${item.id}`}>
            진행 상태
          </label>
          <StatusSelect
            id={`rm-detail-status-${item.id}`}
            label={`${item.title} 진행 상태`}
            value={status}
            onChange={onChangeStatus}
          />
        </div>

        {target && (
          <section className="rm-detail__section rm-detail__link-feature">
            <button
              type="button"
              className="rm-button"
              onClick={() => (onNavigate ? onNavigate(target.path) : setNotConnected(true))}
            >
              {target.buttonLabel}
              <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" style={{ display: 'inline-block', verticalAlign: '-3px', marginLeft: 4 }} />
            </button>
            {notConnected && (
              <p className="rm-muted" role="status">
                아직 연결되지 않은 기능이에요. {target.name} 기능이 합쳐지면 이 버튼으로 바로 이동할 수 있어요.
              </p>
            )}
          </section>
        )}

        {prerequisites.length > 0 && (
          <section className="rm-detail__section">
            <h3 className="rm-detail__heading">먼저 할 일</h3>
            <ul className="rm-detail__prereqs">
              {prerequisites.map(({ item: prereq, status: prereqStatus }) => (
                <li key={prereq.id}>
                  <button type="button" className="rm-link-button" onClick={() => onOpenItem(prereq.id)}>
                    {prereq.title}
                  </button>
                  <span className={`rm-tag rm-tag--status-${prereqStatus}`}>{ITEM_STATUS_LABELS[prereqStatus]}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="rm-detail__section">
          <h3 className="rm-detail__heading">이렇게 하세요</h3>
          <p>{detail.howTo}</p>
        </section>

        <section className="rm-detail__section">
          <h3 className="rm-detail__heading">어디서</h3>
          <p>{detail.where}</p>
          {detail.links.length > 0 && (
            <ul className="rm-detail__links">
              {detail.links.map((link) => (
                <li key={link.url}>
                  {/* 앱 안의 주소(다른 기능 화면)는 같은 탭, 외부 누리집은 새 탭 */}
                  {isInternalUrl(link.url) ? (
                    <a href={link.url}>
                      {link.label}
                      <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" style={{ display: 'inline-block', verticalAlign: '-3px', marginLeft: 4 }} />
                    </a>
                  ) : (
                    <a href={link.url} target="_blank" rel="noopener noreferrer">
                      {link.label} ↗
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {detail.checklist.length > 0 && (
          <section className="rm-detail__section">
            <h3 className="rm-detail__heading">
              준비물·확인할 것{' '}
              <span className="rm-muted">
                {checkedCount}/{detail.checklist.length}
              </span>
            </h3>
            <ul className="rm-checklist">
              {detail.checklist.map((text, index) => {
                const id = `rm-check-${item.id}-${index}`
                return (
                  <li key={text}>
                    <input id={id} type="checkbox" checked={checked.includes(text)} onChange={() => onToggleCheck(text)} />
                    <label htmlFor={id}>{text}</label>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        <section className="rm-detail__section rm-detail__caution">
          <h3 className="rm-detail__heading">주의하세요</h3>
          <p>{detail.caution}</p>
        </section>
      </div>
    </Modal>
  )
}
