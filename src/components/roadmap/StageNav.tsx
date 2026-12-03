import { Check } from 'lucide-react'
import { useRef, type KeyboardEvent } from 'react'
import type { Stage, StageId } from '@/lib/roadmap/data/types'
import type { ProgressRate } from '@/lib/roadmap/logic/stats'
import { useSlidingIndicator } from '@/components/shared/motion'

export interface StageNavEntry {
  stage: Stage
  rate: ProgressRate | undefined
  complete: boolean
}

/**
 * 왼쪽 단계 목록 (2026-11-30). 누르면 오른쪽 카드에 그 단계의 할 일이 보인다 (탭 목록 + 탭 패널).
 * 완료 단계는 초록 체크, 현재 단계는 초록 테두리 번호, 고른 단계는 연한 초록 바탕.
 * 키보드: ↑↓(좁은 화면은 ←→)로 이동, Home·End. 넓은 화면은 세로·스크롤 따라 고정, 좁은 화면은 가로로 밀어 본다.
 */
export function StageNav({
  entries,
  selectedId,
  currentId,
  panelId,
  onSelect,
}: {
  entries: readonly StageNavEntry[]
  selectedId: StageId | null
  currentId: StageId | null
  /** 오른쪽 단계 카드(탭 패널) id */
  panelId: string
  onSelect: (stageId: StageId) => void
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const navRef = useSlidingIndicator<HTMLElement>([selectedId, entries.length])

  const onKeyDown = (event: KeyboardEvent<HTMLOListElement>) => {
    const index = entries.findIndex((entry) => entry.stage.id === selectedId)
    const step =
      event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 0
    let next = -1
    if (step) next = (index + step + entries.length) % entries.length
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = entries.length - 1
    if (next < 0) return
    event.preventDefault()
    onSelect(entries[next].stage.id)
    refs.current[next]?.focus()
  }

  return (
    <nav ref={navRef} className="rm-card rm-stage-nav" aria-labelledby="rm-stage-nav-title">
      {/* 선택 표시: 넓은 화면의 세로 목록에서 단계를 바꾸면 0.25초 동안 미끄러진다 (2026-12-03) */}
      <span className="motion-indicator rm-stage-nav__indicator" aria-hidden="true" />
      <h2 id="rm-stage-nav-title" className="rm-stage-nav__title">
        {entries.length}단계
      </h2>
      <ol className="rm-stage-nav__list" role="tablist" aria-orientation="vertical" aria-labelledby="rm-stage-nav-title" onKeyDown={onKeyDown}>
        {entries.map(({ stage, rate, complete }, i) => {
          const selected = stage.id === selectedId
          const current = stage.id === currentId
          return (
            <li key={stage.id} role="none" className={`rm-stage-nav__item ${complete ? 'is-complete' : ''}`}>
              <button
                ref={(node) => {
                  refs.current[i] = node
                }}
                type="button"
                role="tab"
                id={`rm-stage-tab-${stage.id}`}
                aria-selected={selected}
                aria-controls={panelId}
                tabIndex={selected ? 0 : -1}
                data-indicator-active={selected ? 'true' : undefined}
                className={`rm-stage-nav__button ${selected ? 'is-selected' : ''} ${current ? 'is-current' : ''}`}
                onClick={() => onSelect(stage.id)}
              >
                <span className="rm-stage-nav__mark" aria-hidden="true">
                  {complete ? <Check size={14} strokeWidth={3} /> : stage.order}
                </span>
                <span className="rm-stage-nav__name">
                  {stage.order} {stage.title}
                  {complete && <span className="rm-visually-hidden"> (완료)</span>}
                  {current && !complete && <span className="rm-visually-hidden"> (지금 단계)</span>}
                </span>
                {rate && (
                  <span className="rm-stage-nav__count">
                    {rate.done}/{rate.total}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
