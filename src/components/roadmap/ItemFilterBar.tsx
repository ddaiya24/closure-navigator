import { ITEM_FILTERS, type ItemFilter } from '@/lib/roadmap/logic/stageView'

interface ItemFilterBarProps {
  value: ItemFilter
  counts: Record<ItemFilter, number>
  onChange: (filter: ItemFilter) => void
}

/** 첫 단계 위의 할 일 필터: [전체] [미완료] [이번 주] [마감 임박] (2026-11-30). 개수는 요약 카드와 같은 계산 */
export function ItemFilterBar({ value, counts, onChange }: ItemFilterBarProps) {
  return (
    <div className="rm-filter" role="group" aria-label="할 일 보기">
      {ITEM_FILTERS.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          className="rm-filter__button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
        >
          {label}
          <span className="rm-filter__count">{counts[id]}</span>
        </button>
      ))}
    </div>
  )
}
