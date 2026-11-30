import { Check, Feather } from 'lucide-react'
import { formatDotDate } from '@/lib/roadmap/logic/format'
import type { TimelinePoint } from '@/lib/roadmap/logic/timeline'

/**
 * 주요 일정 타임라인 (2026-11-30). 오늘 · 큰 고비가 되는 할 일 · 폐업일을 같은 간격으로 한 줄에.
 * 오늘까지는 초록 선, 폐업일은 가장 크게. 꼭 지켜야 하는 기한에는 '마감' 표시. 할 일 점을 누르면 상세 패널.
 * 좁은 화면에서는 카드 안에서 가로로 밀어 본다.
 */
export function RoadmapTimeline({
  points,
  today,
  onOpenItem,
}: {
  points: readonly TimelinePoint[]
  today: string
  onOpenItem: (itemId: string) => void
}) {
  const todayIndex = Math.max(
    0,
    points.findIndex((point) => point.kind === 'today'),
  )
  const last = Math.max(1, points.length - 1)
  // 선은 첫 점과 마지막 점의 가운데 사이: 칸 하나의 절반씩 안쪽에서 시작·끝
  const inset = `${50 / points.length}%`
  const passed = `calc((100% - 2 * ${inset}) * ${todayIndex / last})`

  return (
    <section className="rm-card rm-timeline" aria-label="주요 일정">
      <div className="rm-timeline__scroll">
        <ol className="rm-timeline__track" style={{ gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))` }}>
          <span className="rm-timeline__line" style={{ left: inset, right: inset }} aria-hidden="true" />
          <span className="rm-timeline__line rm-timeline__line--passed" style={{ left: inset, width: passed }} aria-hidden="true" />
          {points.map((point) => (
            <li key={point.key} className={`rm-timeline__point rm-timeline__point--${point.kind} is-${point.state}`}>
              {point.kind === 'item' && point.itemId ? (
                <button
                  type="button"
                  className="rm-timeline__hit"
                  aria-haspopup="dialog"
                  onClick={() => onOpenItem(point.itemId as string)}
                >
                  <PointBody point={point} today={today} />
                </button>
              ) : (
                <span className="rm-timeline__hit">
                  <PointBody point={point} today={today} />
                </span>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function PointBody({ point, today }: { point: TimelinePoint; today: string }) {
  return (
    <>
      <span className="rm-timeline__dot" aria-hidden="true">
        {point.kind === 'today' && <Feather size={15} strokeWidth={2} />}
        {point.kind === 'item' && point.state === 'done' && <Check size={10} strokeWidth={3.5} />}
      </span>
      <span className="rm-timeline__name">
        {point.label}
        {point.required && point.state !== 'done' && <span className="rm-timeline__badge">마감</span>}
        {point.state === 'done' && point.kind === 'item' && <span className="rm-visually-hidden"> (완료)</span>}
        {point.state === 'overdue' && <span className="rm-visually-hidden"> (지남)</span>}
      </span>
      <span className="rm-timeline__date">{formatDotDate(point.date, today)}</span>
    </>
  )
}
