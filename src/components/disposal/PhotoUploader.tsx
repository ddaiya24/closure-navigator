'use client'

import type { ChangeEvent } from 'react'
import { MAX_PHOTOS, type Photo } from './hooks/usePhotos'

interface PhotoUploaderProps {
  photos: Photo[]
  processing: number
  error: string | null
  onAddFiles: (files: File[]) => void
  onRemove: (id: string) => void
}

function formatKB(bytes: number): string {
  return `${Math.round(bytes / 1024).toLocaleString('ko-KR')}KB`
}

function formatOriginal(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)}MB` : formatKB(bytes)
}

export function PhotoUploader({ photos, processing, error, onAddFiles, onRemove }: PhotoUploaderProps) {
  const total = photos.length + processing
  const full = total >= MAX_PHOTOS

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    // 같은 사진을 지웠다가 다시 고를 수 있도록 값을 비운다
    event.target.value = ''
    if (files.length > 0) onAddFiles(files)
  }

  return (
    <section className="rounded-[var(--radius-card)] border border-line bg-card p-5 sm:p-6">
      <h2 className="text-section-title">매장 사진 올리기</h2>
      <p className="mt-1 text-sm text-ink-soft">매장을 구역별로 2~4장 나눠 찍어 주세요.</p>
      <ul className="mt-3 space-y-1 text-sm text-ink-muted">
        <li>· 테이블·의자·주방 집기가 잘 보이도록 한 구역씩 찍어요.</li>
        <li>· 밝은 곳에서 흔들리지 않게 찍으면 더 정확해요.</li>
        <li>· 같은 물건이 여러 사진에 겹치지 않게 찍어 주세요.</li>
      </ul>

      <label
        className={`mt-4 flex min-h-14 items-center justify-center rounded-xl border-2 border-dashed px-4 text-center font-semibold ${
          full
            ? 'cursor-not-allowed border-line text-ink-muted'
            : 'cursor-pointer border-brand-200 bg-brand-50 text-brand-700 active:bg-brand-100'
        }`}
      >
        <input
          type="file"
          accept="image/*"
          multiple
          disabled={full}
          onChange={handleChange}
          className="sr-only"
        />
        {full ? `사진 ${MAX_PHOTOS}장을 모두 골랐어요` : '사진 찍기 또는 앨범에서 고르기'}
      </label>
      <p className="mt-2 text-right text-sm text-ink-muted tabular">
        {photos.length} / {MAX_PHOTOS}장
      </p>

      {error && (
        <p role="alert" className="mt-2 rounded-lg bg-loss-50 px-3 py-2 text-sm text-loss-700">
          {error}
        </p>
      )}

      {(photos.length > 0 || processing > 0) && (
        <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          {photos.map((photo, index) => (
            <li key={photo.id} className="motion-scale-in overflow-hidden rounded-xl border border-line">
              <div className="relative bg-surface">
                <img
                  src={photo.dataUrl}
                  alt={`${index + 1}번째 매장 사진`}
                  className="aspect-[4/3] w-full object-contain"
                />
                <span className="absolute left-2 top-2 rounded-md bg-ink/70 px-1.5 py-0.5 text-xs font-semibold text-white">
                  {index + 1}
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(photo.id)}
                  aria-label={`${index + 1}번째 사진 지우기`}
                  className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-ink/70 text-lg leading-none text-white"
                >
                  ×
                </button>
              </div>
              <div className="px-2.5 py-2 text-xs text-ink-soft tabular">
                <p>
                  {photo.width.toLocaleString('ko-KR')} × {photo.height.toLocaleString('ko-KR')}px
                </p>
                <p>
                  {formatKB(photo.bytes)}
                  <span className="text-ink-muted"> (원본 {formatOriginal(photo.originalBytes)})</span>
                </p>
              </div>
            </li>
          ))}
          {Array.from({ length: processing }, (_, i) => (
            <li
              key={`processing-${i}`}
              className="motion-skeleton flex aspect-[4/3] items-center justify-center rounded-xl border border-line text-sm text-ink-muted"
            >
              사진 줄이는 중…
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
