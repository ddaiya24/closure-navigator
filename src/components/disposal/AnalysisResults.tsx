'use client'

import type { Photo } from './hooks/usePhotos'
import type { AnalysisResult } from './hooks/useAnalysis'

interface AnalysisResultsProps {
  photos: Photo[]
  results: Record<string, AnalysisResult>
}

// 임시 화면: 사진별 분석 결과 JSON을 그대로 보여 준다. 목록 편집 화면으로 바꿀 예정.
export function AnalysisResults({ photos, results }: AnalysisResultsProps) {
  const shown = photos.filter((photo) => results[photo.id])
  if (shown.length === 0) return null

  return (
    <section className="rounded-[var(--radius-card)] bg-card p-5 shadow-sm">
      <h2 className="text-base font-bold">분석 결과 (JSON)</h2>
      <div className="mt-3 space-y-4">
        {shown.map((photo) => {
          const index = photos.indexOf(photo)
          const result = results[photo.id]
          return (
            <div key={photo.id}>
              <p className="text-sm font-semibold">
                {index + 1}번째 사진
                {result.status === 'done' && (
                  <span className="ml-1 font-normal text-ink-muted">· 품목 {result.items.length}개</span>
                )}
              </p>
              {result.status === 'loading' && <p className="mt-1 text-sm text-ink-muted">분석하는 중… (최대 1분)</p>}
              {result.status === 'error' && (
                <p role="alert" className="mt-1 rounded-lg bg-loss-50 px-3 py-2 text-sm text-loss-700">
                  {result.error}
                </p>
              )}
              {result.status === 'done' && (
                <pre className="mt-1 max-h-96 overflow-auto rounded-lg bg-surface p-3 text-xs leading-relaxed">
                  {JSON.stringify({ photoIndex: index, items: result.items }, null, 2)}
                </pre>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
