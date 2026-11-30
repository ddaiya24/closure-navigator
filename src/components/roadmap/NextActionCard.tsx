import { ArrowRight } from 'lucide-react'
import type { Stage } from '@/lib/roadmap/data/types'
import { formatDday } from '@/lib/roadmap/logic/format'
import type { ItemStatus } from '@/lib/roadmap/logic/progress'
import type { NextItem } from '@/lib/roadmap/logic/stageView'
import { overdueLevel } from '@/lib/roadmap/logic/stats'

/**
 * '다음 할 일' 강조 카드 (짙은 초록, 2026-11-30). 끝나지 않은 할 일 중 마감이 가장 이른 것.
 * [시작하기]: 미완료면 '진행 중'으로 바꾸고 상세 패널을 연다. 이미 진행 중이면 [이어서 하기]로 상세만 연다.
 */
export function NextActionCard({
  next,
  stage,
  status,
  onStart,
}: {
  next: NextItem | null
  stage: Stage | undefined
  status: ItemStatus
  onStart: () => void
}) {
  if (!next) {
    return (
      <article className="rm-next" aria-labelledby="rm-next-title">
        <p className="rm-next__eyebrow">다음 할 일</p>
        <h2 id="rm-next-title" className="rm-next__title">
          모든 할 일을 마쳤어요
        </h2>
        <p className="rm-next__summary">폐업 이후에 챙길 일은 각 단계에서 다시 확인할 수 있어요.</p>
      </article>
    )
  }

  const { item, daysLeft } = next
  const required = overdueLevel(item) === 'required'
  const badge =
    daysLeft === null
      ? null
      : daysLeft < 0
        ? `${required ? '마감 지남' : '권장 시점 지남'} · ${formatDday(daysLeft)}`
        : `${required ? '마감' : '권장'} · ${formatDday(daysLeft)}`

  return (
    <article className="rm-next" aria-labelledby="rm-next-title">
      <div className="rm-next__tags">
        <span className="rm-next__eyebrow">다음 할 일</span>
        {badge && <span className={`rm-next__badge ${required ? 'rm-next__badge--required' : ''}`}>{badge}</span>}
        {stage && (
          <span className="rm-next__stage">
            {stage.order}단계 {stage.title}
          </span>
        )}
      </div>
      <div className="rm-next__body">
        <div className="rm-next__text">
          <h2 id="rm-next-title" className="rm-next__title">
            {item.title}
          </h2>
          <p className="rm-next__summary">{item.summary}</p>
        </div>
        <button type="button" className="rm-next__button" aria-haspopup="dialog" onClick={onStart}>
          {status === 'doing' ? '이어서 하기' : '시작하기'}
          <ArrowRight size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </article>
  )
}
