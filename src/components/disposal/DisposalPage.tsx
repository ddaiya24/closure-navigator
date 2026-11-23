'use client'

import { AnalysisResults } from './AnalysisResults'
import { PhotoUploader } from './PhotoUploader'
import { useAnalysis } from './hooks/useAnalysis'
import { usePhotos } from './hooks/usePhotos'

// 사진 기반 처분 물품 정리 화면. 목록 편집·가격·판매글 단계는 이후 단계에서 채운다.
export function DisposalPage() {
  const { photos, processing, error, addFiles, removePhoto } = usePhotos()
  const { results, running, analyze } = useAnalysis()
  const canAnalyze = photos.length > 0 && processing === 0 && !running

  return (
    <main className="mx-auto max-w-2xl px-4 py-6 sm:py-10">
      <h1 className="text-xl font-bold">처분 물품 정리</h1>
      <p className="mt-1 text-sm text-ink-soft">
        매장 사진을 올리면 AI가 가구·집기 목록 초안을 만들어 드려요. 최종 목록과 가격은 직접 확정해요.
      </p>
      <div className="mt-5 space-y-4">
        <PhotoUploader
          photos={photos}
          processing={processing}
          error={error}
          onAddFiles={addFiles}
          onRemove={removePhoto}
        />
        <button
          type="button"
          onClick={() => analyze(photos)}
          disabled={!canAnalyze}
          className="flex min-h-14 w-full items-center justify-center rounded-xl bg-brand-600 px-4 font-semibold text-white active:bg-brand-700 disabled:bg-line disabled:text-ink-muted"
        >
          {running ? '분석하는 중…' : photos.length > 0 ? `사진 ${photos.length}장 분석하기` : '사진을 올리면 분석할 수 있어요'}
        </button>
        <AnalysisResults photos={photos} results={results} />
      </div>
    </main>
  )
}
