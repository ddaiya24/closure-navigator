'use client'

import { boxPhotoIndex, type DetectedItem } from '@/lib/disposal'
import type { AnalysisStatus } from './hooks/useAnalysis'
import type { Photo } from './hooks/usePhotos'
import { boxColor, toPercentRect } from './utils/geometry'

interface PhotoBoxViewerProps {
  photos: Photo[]
  items: DetectedItem[]
  statuses: Record<string, AnalysisStatus>
  activePhoto: number
  onActivePhoto: (index: number) => void
  selectedId: string | null
  onSelect: (itemId: string) => void
  onRetry: (index: number) => void
  retryDisabled: boolean
}

// 사진 위에 품목별 박스를 그린다. 박스를 누르면 목록의 해당 품목이 강조된다.
export function PhotoBoxViewer({
  photos,
  items,
  statuses,
  activePhoto,
  onActivePhoto,
  selectedId,
  onSelect,
  onRetry,
  retryDisabled,
}: PhotoBoxViewerProps) {
  const photo = photos[activePhoto]
  if (!photo) return null
  const status = statuses[photo.id]

  return (
    <section className="rounded-[var(--radius-card)] border border-line bg-card p-5 sm:p-6">
      {photos.length > 1 && (
        <div role="tablist" aria-label="사진 선택" className="mb-3 flex gap-2 overflow-x-auto">
          {photos.map((p, index) => {
            const s = statuses[p.id]
            const active = index === activePhoto
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onActivePhoto(index)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold ${
                  active ? 'bg-ink text-white' : 'bg-surface text-ink-soft'
                }`}
              >
                사진 {index + 1}
                {s?.status === 'loading' && ' · 분석 중'}
                {s?.status === 'error' && ' · 실패'}
              </button>
            )
          })}
        </div>
      )}

      <div className="relative overflow-hidden rounded-xl bg-surface">
        {photo.dataUrl ? (
          <img src={photo.dataUrl} alt={`${activePhoto + 1}번째 매장 사진`} className="block h-auto w-full" />
        ) : (
          // 저장 공간이 모자라 사진을 빼고 저장한 경우. 박스 위치는 같은 비율의 빈 칸 위에 그린다
          <div
            className="flex w-full items-center justify-center p-4 text-center text-sm text-ink-muted"
            style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
          >
            사진이 저장되지 않아 보여 드릴 수 없어요. 목록과 박스 위치는 그대로예요.
          </div>
        )}
        {items.map((item, itemIndex) =>
          item.boxes.map((box, boxIndex) => {
            if (boxPhotoIndex(item, box) !== activePhoto) return null
            const selected = item.id === selectedId
            const dimmed = selectedId !== null && !selected
            const color = boxColor(itemIndex)
            return (
              <button
                key={`${item.id}-${boxIndex}`}
                type="button"
                onClick={() => onSelect(item.id)}
                aria-label={`${itemIndex + 1}번 ${item.name || '이름 없는 품목'} 박스`}
                className="absolute rounded-sm transition-opacity"
                style={{
                  ...toPercentRect(box, photo.width, photo.height),
                  border: `${selected ? 3 : 2}px solid ${color}`,
                  backgroundColor: selected ? `${color}33` : 'transparent',
                  opacity: dimmed ? 0.35 : 1,
                  zIndex: selected ? 2 : 1,
                }}
              >
                <span
                  className="absolute left-0 top-0 px-1 text-[11px] font-semibold leading-4 text-white"
                  style={{ backgroundColor: color }}
                >
                  {itemIndex + 1}
                </span>
              </button>
            )
          }),
        )}
        {status?.status === 'loading' && (
          <div className="motion-sweep absolute inset-0 flex items-center justify-center bg-ink/40 text-sm font-semibold text-white">
            분석하는 중… (최대 1분)
          </div>
        )}
      </div>

      {status?.status === 'error' && (
        <div role="alert" className="mt-3 rounded-lg bg-loss-50 px-3 py-2 text-sm text-loss-700">
          <p>{status.error}</p>
          <button
            type="button"
            onClick={() => onRetry(activePhoto)}
            disabled={retryDisabled || !photo.dataUrl}
            className="mt-2 rounded-lg bg-loss-600 px-3 py-1.5 text-button text-white disabled:opacity-50"
          >
            이 사진 다시 분석하기
          </button>
        </div>
      )}
      {status?.status === 'done' && (
        <p className="mt-2 text-sm text-ink-muted">
          이 사진에서 품목 {status.count}개를 찾았어요. 박스를 누르면 아래 목록에서 해당 품목을 보여 줘요.
        </p>
      )}
    </section>
  )
}
