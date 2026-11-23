'use client'

import { useState } from 'react'
import { boxPhotoIndex } from '@/lib/disposal'
import { ItemList } from './ItemList'
import { PhotoBoxViewer } from './PhotoBoxViewer'
import { PhotoUploader } from './PhotoUploader'
import { ListingPanel } from './ListingPanel'
import { PricingPanel } from './PricingPanel'
import { useAnalysis } from './hooks/useAnalysis'
import { useItemList } from './hooks/useItemList'
import { useListings } from './hooks/useListings'
import { usePricing } from './hooks/usePricing'
import { usePhotos } from './hooks/usePhotos'

type Step = 'list' | 'price'

// 사진 기반 처분 물품 정리 화면. 사진 업로드 → 분석 → 목록 편집·확정 → (다음 단계) 가격
export function DisposalPage() {
  const { photos, processing, error, addFiles, removePhoto, clearPhotos } = usePhotos()
  const analysis = useAnalysis()
  const list = useItemList()
  const [activePhoto, setActivePhoto] = useState(0)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [step, setStep] = useState<Step>('list')
  const pricing = usePricing()
  // 품목 id → 확정한 판매가(1개 기준). null이면 아직 확정 전
  const [confirmedPrices, setConfirmedPricesState] = useState<Record<string, number> | null>(null)
  const listings = useListings()
  // 가격이 바뀌면 이미 만든 판매글은 옛 가격을 담고 있으므로 지운다
  function setConfirmedPrices(prices: Record<string, number> | null) {
    setConfirmedPricesState(prices)
    listings.reset()
  }

  const canAnalyze = photos.length > 0 && processing === 0 && !analysis.running

  function startAnalysis() {
    setActivePhoto(0)
    analysis.run(
      photos.map((photo, index) => ({ photo, index })),
      list.addAnalyzed,
    )
  }

  function retry(index: number) {
    const photo = photos[index]
    if (photo) analysis.run([{ photo, index }], list.addAnalyzed)
  }

  function restart() {
    if (!window.confirm('사진과 분석 결과를 모두 지우고 처음부터 다시 할까요?')) return
    clearPhotos()
    analysis.reset()
    list.clear()
    setSelectedId(null)
    setActivePhoto(0)
    setStep('list')
    setConfirmedPrices(null)
  }

  // 박스를 누르면 목록의 품목으로 스크롤해 강조한다
  function selectFromPhoto(itemId: string) {
    setSelectedId(itemId)
    document.getElementById(`disposal-item-${itemId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  // 목록에서 고르면 그 품목의 박스가 있는 사진으로 넘긴다
  function selectFromList(itemId: string) {
    setSelectedId(itemId)
    const item = list.items.find((i) => i.id === itemId)
    if (!item) return
    const onActive = item.boxes.some((box) => boxPhotoIndex(item, box) === activePhoto)
    if (!onActive && item.boxes.length > 0) setActivePhoto(boxPhotoIndex(item, item.boxes[0]))
  }

  function addManual() {
    const id = list.addManual(activePhoto)
    setSelectedId(id)
    // 새 항목이 그려진 뒤 이름 칸으로 이동
    requestAnimationFrame(() => {
      const el = document.getElementById(`disposal-item-${id}`)
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      el?.querySelector<HTMLInputElement>('input[type="text"]')?.focus()
    })
  }

  function handleConfirm() {
    if (!list.confirm()) {
      const first = list.items.find((item) => !item.name.trim() || item.confidence === 'low')
      if (first) selectFromPhoto(first.id)
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-6 sm:py-10">
      <h1 className="text-xl font-bold">처분 물품 정리</h1>
      <p className="mt-1 text-sm text-ink-soft">
        매장 사진을 올리면 AI가 가구·집기 목록 초안을 만들어 드려요. 최종 목록과 가격은 직접 확정해요.
      </p>

      <div className="mt-5 space-y-4">
        {!analysis.started ? (
          <>
            <PhotoUploader
              photos={photos}
              processing={processing}
              error={error}
              onAddFiles={addFiles}
              onRemove={removePhoto}
            />
            <button
              type="button"
              onClick={startAnalysis}
              disabled={!canAnalyze}
              className="flex min-h-14 w-full items-center justify-center rounded-xl bg-brand-600 px-4 font-semibold text-white active:bg-brand-700 disabled:bg-line disabled:text-ink-muted"
            >
              {photos.length > 0 ? `사진 ${photos.length}장 분석하기` : '사진을 올리면 분석할 수 있어요'}
            </button>
          </>
        ) : (
          <>
            <PhotoBoxViewer
              photos={photos}
              items={list.items}
              statuses={analysis.statuses}
              activePhoto={activePhoto}
              onActivePhoto={setActivePhoto}
              selectedId={selectedId}
              onSelect={selectFromPhoto}
              onRetry={retry}
              retryDisabled={analysis.running}
            />
            <ItemList
              items={list.items}
              photoCount={photos.length}
              selectedId={selectedId}
              onSelect={selectFromList}
              onUpdate={list.update}
              onRemove={(id) => {
                list.remove(id)
                if (selectedId === id) setSelectedId(null)
              }}
              onMerge={(a, b, qty) => {
                list.merge(a, b, qty)
                setSelectedId(a)
              }}
              onAdd={addManual}
              confirmed={list.confirmed}
              problems={list.problems}
              onConfirm={handleConfirm}
              onUnlock={() => {
                list.unlock()
                setStep('list')
                setConfirmedPrices(null)
              }}
              busy={analysis.running}
            />

            {step === 'list' && (
              <button
                type="button"
                disabled={!list.confirmed}
                onClick={() => setStep('price')}
                className="flex min-h-14 w-full items-center justify-center rounded-xl bg-brand-600 px-4 font-semibold text-white disabled:bg-line disabled:text-ink-muted"
              >
                {list.confirmed ? '다음: 중고 가격 정하기' : "'목록 확정'을 누르면 다음 단계로 갈 수 있어요"}
              </button>
            )}
            {step === 'price' && list.confirmed && (
              <PricingPanel
                items={list.items}
                stateOf={pricing.stateOf}
                onSearch={pricing.search}
                onSearchAll={pricing.searchAll}
                confirmedPrices={confirmedPrices}
                onConfirm={setConfirmedPrices}
                onUnlock={() => setConfirmedPrices(null)}
              />
            )}
            {step === 'price' && list.confirmed && confirmedPrices && (
              <ListingPanel
                items={list.items}
                photos={photos}
                prices={confirmedPrices}
                listings={listings.listings}
                onGenerate={listings.generate}
                onGenerateMissing={listings.generateMissing}
                onEdit={listings.edit}
              />
            )}

            <button type="button" onClick={restart} className="w-full py-2 text-sm text-ink-muted underline">
              사진 다시 고르기 (처음부터)
            </button>
          </>
        )}
      </div>
    </main>
  )
}
