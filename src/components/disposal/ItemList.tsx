'use client'

import { useState } from 'react'
import {
  boxPhotoIndex,
  CONDITION_LABELS,
  MAX_SCORE,
  MIN_SCORE,
  type ConfirmProblem,
  type DetectedItem,
  type ItemPatch,
} from '@/lib/disposal'
import { boxColor } from './utils/geometry'
import { RevealGroup } from '@/components/shared/motion'

interface ItemListProps {
  items: DetectedItem[]
  photoCount: number
  selectedId: string | null
  onSelect: (itemId: string) => void
  onUpdate: (id: string, patch: ItemPatch) => void
  onRemove: (id: string) => void
  onMerge: (firstId: string, secondId: string, quantity: number) => void
  onAdd: () => void
  confirmed: boolean
  problems: ConfirmProblem[]
  onConfirm: () => void
  onUnlock: () => void
  busy: boolean
}

const SCORES = Array.from({ length: MAX_SCORE - MIN_SCORE + 1 }, (_, i) => MAX_SCORE - i)

function photoLabel(item: DetectedItem): string {
  const indexes = new Set([item.photoIndex, ...item.boxes.map((box) => boxPhotoIndex(item, box))])
  return `사진 ${[...indexes].sort((a, b) => a - b).map((i) => i + 1).join('·')}`
}

export function ItemList({
  items,
  photoCount,
  selectedId,
  onSelect,
  onUpdate,
  onRemove,
  onMerge,
  onAdd,
  confirmed,
  problems,
  onConfirm,
  onUnlock,
  busy,
}: ItemListProps) {
  const [mergeMode, setMergeMode] = useState(false)
  const [picks, setPicks] = useState<string[]>([])
  const [mergeQty, setMergeQty] = useState(1)
  const locked = confirmed
  const canMerge = photoCount > 1 && items.length >= 2 && !locked
  const lowCount = items.filter((item) => item.confidence === 'low').length
  const problemIds = new Set(problems.map((p) => p.itemId))

  function togglePick(id: string) {
    const next = picks.includes(id) ? picks.filter((p) => p !== id) : [...picks, id].slice(-2)
    setPicks(next)
    if (next.length === 2) {
      // 같은 물건이 두 사진에 찍힌 경우가 많아 큰 쪽을 기본값으로 둔다. 사용자가 바꾼다.
      const [a, b] = next.map((pid) => items.find((item) => item.id === pid))
      setMergeQty(Math.max(a?.quantity ?? 1, b?.quantity ?? 1))
    }
  }

  function exitMerge() {
    setMergeMode(false)
    setPicks([])
  }

  function handleRemove(item: DetectedItem) {
    if (window.confirm(`'${item.name || '이름 없는 품목'}'을 목록에서 지울까요?`)) onRemove(item.id)
  }

  const [pickA, pickB] = picks.map((id) => items.find((item) => item.id === id))

  return (
    <section className="rounded-[var(--radius-card)] border border-line bg-card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-section-title">
          처분 품목 <span className="text-ink-muted tabular">{items.length}개</span>
        </h2>
        {canMerge && !mergeMode && (
          <button
            type="button"
            onClick={() => setMergeMode(true)}
            className="rounded-lg border border-line px-3 py-1.5 text-sm text-button text-ink-soft"
          >
            합치기
          </button>
        )}
      </div>
      {!locked && lowCount > 0 && (
        <p className="mt-1 text-sm text-caution-700">
          확인이 필요한 품목이 {lowCount}개 있어요. 사진과 비교해 이름·수량을 확인한 뒤 &apos;확인&apos;을 눌러 주세요.
        </p>
      )}

      {mergeMode && (
        <div className="mt-3 rounded-xl border border-brand-200 bg-brand-50 p-3 text-sm">
          <p className="font-semibold text-brand-700">
            여러 사진에 같은 물건이 찍혔다면 두 항목을 골라 하나로 합쳐요. ({picks.length}/2 선택)
          </p>
          {pickA && pickB && (
            <div className="mt-2 space-y-2">
              <p className="text-ink-soft">
                &apos;{pickA.name}&apos;({pickA.quantity}개) + &apos;{pickB.name}&apos;({pickB.quantity}개) → 이름은 &apos;
                {pickA.name}&apos;으로 남아요.
              </p>
              <label className="flex items-center gap-2">
                <span>합친 수량</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={mergeQty}
                  onChange={(e) => setMergeQty(Number(e.target.value))}
                  className="w-20 rounded-lg border border-line bg-card px-2 py-1.5 text-right tabular"
                />
                <span>개</span>
              </label>
              <p className="text-xs text-ink-muted">같은 물건을 두 번 센 것이면 큰 쪽, 서로 다른 물건이면 두 수를 더한 값으로 정해 주세요.</p>
            </div>
          )}
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              disabled={!pickA || !pickB || !(mergeQty >= 1)}
              onClick={() => {
                if (pickA && pickB) onMerge(pickA.id, pickB.id, mergeQty)
                exitMerge()
              }}
              className="flex-1 rounded-lg bg-brand-600 px-3 py-2 text-button text-white disabled:bg-line disabled:text-ink-muted"
            >
              합치기 완료
            </button>
            <button type="button" onClick={exitMerge} className="rounded-lg border border-line bg-card px-3 py-2 text-button">
              취소
            </button>
          </div>
        </div>
      )}

      <RevealGroup as="ul" key={items.length > 0 ? 'items' : 'empty'} className="mt-3 grid gap-3 md:grid-cols-2">
        {items.map((item, index) => {
          const selected = item.id === selectedId
          const picked = picks.includes(item.id)
          const hasProblem = problemIds.has(item.id)
          return (
            <li
              key={item.id}
              id={`disposal-item-${item.id}`}
              onClick={() => (mergeMode ? togglePick(item.id) : onSelect(item.id))}
              className={`scroll-mt-4 rounded-xl border p-3 transition-colors ${
                selected ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-200' : hasProblem ? 'border-loss-500' : 'border-line'
              } ${mergeMode ? 'cursor-pointer' : ''} ${picked ? 'bg-brand-100' : ''}`}
            >
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {mergeMode && (
                  <input type="checkbox" readOnly checked={picked} aria-label={`${index + 1}번 품목 합치기 선택`} className="size-4" />
                )}
                <span
                  className="flex size-5 items-center justify-center rounded text-[11px] font-semibold text-white"
                  style={{ backgroundColor: boxColor(index) }}
                >
                  {index + 1}
                </span>
                <span className="rounded bg-surface px-1.5 py-0.5 text-ink-soft">{item.boxes.length > 0 ? photoLabel(item) : '직접 추가'}</span>
                <span className="text-ink-muted">
                  {item.category}
                  {item.material && ` · ${item.material}`}
                </span>
                {item.confidence === 'low' && (
                  <span className="ml-auto flex items-center gap-1">
                    <span className="rounded bg-caution-100 px-1.5 py-0.5 font-semibold text-caution-700">확인 필요</span>
                    {!locked && !mergeMode && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onUpdate(item.id, { confidence: 'high' })
                        }}
                        className="rounded border border-caution-500 px-1.5 py-0.5 text-button text-caution-700"
                      >
                        확인
                      </button>
                    )}
                  </span>
                )}
              </div>

              <input
                type="text"
                value={item.name}
                placeholder="품목 이름 (예: 업소용 냉장고)"
                disabled={locked || mergeMode}
                onFocus={() => onSelect(item.id)}
                onChange={(e) => onUpdate(item.id, { name: e.target.value })}
                aria-label={`${index + 1}번 품목 이름`}
                className="mt-2 w-full rounded-lg border border-line bg-card px-3 py-2 text-base font-semibold disabled:border-transparent disabled:bg-transparent disabled:px-0"
              />

              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center gap-1">
                  <span className="mr-1 text-sm text-ink-soft">수량</span>
                  <button
                    type="button"
                    disabled={locked || mergeMode || item.quantity <= 1}
                    onClick={() => onUpdate(item.id, { quantity: item.quantity - 1 })}
                    aria-label="수량 줄이기"
                    className="size-9 rounded-lg border border-line text-lg disabled:opacity-40"
                  >
                    −
                  </button>
                  <span className="w-10 text-center font-semibold tabular">{item.quantity}</span>
                  <button
                    type="button"
                    disabled={locked || mergeMode}
                    onClick={() => onUpdate(item.id, { quantity: item.quantity + 1 })}
                    aria-label="수량 늘리기"
                    className="size-9 rounded-lg border border-line text-lg disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <span className="text-ink-soft">상태</span>
                  <select
                    value={item.conditionScore}
                    disabled={locked || mergeMode}
                    onChange={(e) => onUpdate(item.id, { conditionScore: Number(e.target.value) })}
                    className="rounded-lg border border-line bg-card px-2 py-2 disabled:opacity-60"
                  >
                    {SCORES.map((score) => (
                      <option key={score} value={score}>
                        {score}점 · {CONDITION_LABELS[score]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {item.conditionReason && <p className="mt-2 text-xs text-ink-muted">{item.conditionReason}</p>}
              {!locked && !mergeMode && (
                <div className="mt-2 text-right">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleRemove(item)
                    }}
                    className="text-sm font-semibold text-loss-600"
                  >
                    삭제
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </RevealGroup>

      {!locked && !mergeMode && (
        <button
          type="button"
          onClick={onAdd}
          className="mt-3 w-full rounded-xl border-2 border-dashed border-line py-3 text-button text-ink-soft"
        >
          + 항목 추가
        </button>
      )}

      {problems.length > 0 && !locked && (
        <ul role="alert" className="mt-3 space-y-1 rounded-lg bg-loss-50 px-3 py-2 text-sm text-loss-700">
          {problems.map((p, i) => (
            <li key={i}>· {p.message}</li>
          ))}
        </ul>
      )}

      <div className="mt-4">
        {locked ? (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-gain-50 px-3 py-3 text-sm">
            <span className="font-semibold text-gain-700">목록을 확정했어요.</span>
            <button type="button" onClick={onUnlock} className="rounded-lg border border-line bg-card px-3 py-1.5 text-button">
              목록 수정하기
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy || mergeMode}
            className="flex min-h-14 w-full items-center justify-center rounded-full bg-brand-600 px-6 hover:bg-brand-700 text-button text-white disabled:bg-line disabled:text-ink-muted"
          >
            {busy ? '분석이 끝나면 확정할 수 있어요' : '목록 확정'}
          </button>
        )}
      </div>
    </section>
  )
}
