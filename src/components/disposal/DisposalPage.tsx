'use client'

import { useEffect, useState } from 'react'
import {
  addAnalysisUsage,
  boxPhotoIndex,
  clearDisposalData,
  DAILY_ANALYSIS_LIMIT,
  getRemainingAnalyses,
  loadSession,
  saveSession,
  type AnalyzedItem,
  type DisposalSession,
  type SaleRecord,
} from '@/lib/disposal'
import { ItemList } from './ItemList'
import { ListingPanel } from './ListingPanel'
import { PhotoBoxViewer } from './PhotoBoxViewer'
import { PhotoUploader } from './PhotoUploader'
import { PricingPanel } from './PricingPanel'
import { useAnalysis } from './hooks/useAnalysis'
import { useHydrated } from './hooks/useHydrated'
import { useItemList } from './hooks/useItemList'
import { useListings } from './hooks/useListings'
import { usePhotos } from './hooks/usePhotos'
import { usePricing } from './hooks/usePricing'
import { fromStoredPhoto, hasSomethingToSave, toStoredPhoto, toStoredStatuses } from './utils/session'

type Step = 'list' | 'price'

const SAVE_DELAY_MS = 600

// 사진 기반 처분 물품 정리 화면. 사진 업로드 → 분석 → 목록 편집·확정 → 가격 → 판매글·판매 상태
// 작업 상태는 localStorage('closure-navigator:disposal:v1')에 저장해 새로고침해도 이어서 한다.
// 서버에는 localStorage가 없으므로, 브라우저가 화면을 이어받기 전에는 '불러오는 중'만 그린다(로드맵 README '서버 렌더링 주의').
export function DisposalPage() {
  const hydrated = useHydrated()
  if (!hydrated) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-6 sm:py-10">
        <h1 className="text-xl font-semibold">처분 물품 정리</h1>
        <p className="mt-4 text-sm text-ink-muted">저장된 작업을 불러오는 중…</p>
      </main>
    )
  }
  return <DisposalWorkspace />
}

function DisposalWorkspace() {
  // 브라우저에서만 그려지므로 여기서 저장값을 초기값으로 읽는다(처음 한 번)
  const [saved] = useState<DisposalSession | null>(() => loadSession())
  const { photos, processing, error, addFiles, removePhoto, clearPhotos } = usePhotos(saved?.photos.map(fromStoredPhoto))
  const analysis = useAnalysis(saved?.analysis)
  const list = useItemList(saved?.items, saved?.itemsConfirmed)
  const pricing = usePricing()
  const listings = useListings(saved?.listings)
  const [activePhoto, setActivePhoto] = useState(0)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [step, setStep] = useState<Step>(saved?.step ?? 'list')
  // 품목 id → 확정한 판매가(1개 기준). null이면 아직 확정 전
  const [confirmedPrices, setConfirmedPricesState] = useState<Record<string, number> | null>(saved?.confirmedPrices ?? null)
  const [customCovers, setCustomCovers] = useState<Record<string, string>>(saved?.customCovers ?? {})
  const [sales, setSales] = useState<Record<string, SaleRecord>>(saved?.sales ?? {})

  const [remaining, setRemaining] = useState(() => getRemainingAnalyses())
  const [photosDropped, setPhotosDropped] = useState(saved?.photosDropped ?? false)
  const [saveFailed, setSaveFailed] = useState(false)
  const [limitMessage, setLimitMessage] = useState<string | null>(null)

  // 상태가 바뀌면(잠깐 모았다가) 저장한다. 사진 문자열이 커서 렌더링마다 직렬화하지 않고, 상태 값이 바뀔 때만 만든다
  const { statuses } = analysis
  const { items, confirmed: itemsConfirmed } = list
  const listingStates = listings.listings
  useEffect(() => {
    const timer = setTimeout(() => {
      const session: DisposalSession = {
        photos: photos.map(toStoredPhoto),
        analysis: toStoredStatuses(statuses),
        items,
        itemsConfirmed,
        step,
        confirmedPrices,
        listings: Object.fromEntries(
          Object.entries(listingStates).flatMap(([id, l]) => (l.status === 'done' ? [[id, { title: l.title, body: l.body }]] : [])),
        ),
        customCovers,
        sales,
        photosDropped,
        updatedAt: new Date().toISOString(),
      }
      if (!hasSomethingToSave(session)) return
      const result = saveSession(session)
      setSaveFailed(!result.ok)
      if (result.photosDropped) setPhotosDropped(true)
    }, SAVE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [photos, statuses, items, itemsConfirmed, step, confirmedPrices, listingStates, customCovers, sales, photosDropped])

  // 가격이 바뀌면 이미 만든 판매글은 옛 가격을 담고 있으므로 지운다
  function setConfirmedPrices(prices: Record<string, number> | null) {
    setConfirmedPricesState(prices)
    listings.reset()
  }

  // 분석에 성공한 사진만 하루 횟수에 센다
  function onAnalyzed(index: number, items: AnalyzedItem[]) {
    list.addAnalyzed(index, items)
    addAnalysisUsage(1)
    setRemaining(getRemainingAnalyses())
  }

  const canAnalyze = photos.length > 0 && processing === 0 && !analysis.running && remaining > 0

  function startAnalysis() {
    const left = getRemainingAnalyses()
    setRemaining(left)
    if (photos.length > left) {
      setLimitMessage(
        left === 0
          ? `오늘 분석할 수 있는 ${DAILY_ANALYSIS_LIMIT}장을 모두 썼어요. 내일 다시 분석해 주세요.`
          : `오늘은 ${left}장만 더 분석할 수 있어요. 사진을 ${photos.length - left}장 지운 뒤 다시 눌러 주세요.`,
      )
      return
    }
    setLimitMessage(null)
    setActivePhoto(0)
    analysis.run(
      photos.map((photo, index) => ({ photo, index })),
      onAnalyzed,
    )
  }

  function retry(index: number) {
    const photo = photos[index]
    if (!photo || !photo.base64) return
    if (getRemainingAnalyses() < 1) {
      setRemaining(0)
      setLimitMessage(`오늘 분석할 수 있는 ${DAILY_ANALYSIS_LIMIT}장을 모두 썼어요. 내일 다시 분석해 주세요.`)
      return
    }
    analysis.run([{ photo, index }], onAnalyzed)
  }

  function clearAll() {
    if (!window.confirm('사진, 분석 결과, 가격, 판매글을 모두 지울까요? 지운 내용은 되돌릴 수 없어요.')) return
    clearDisposalData()
    clearPhotos()
    analysis.reset()
    list.clear()
    listings.reset()
    setSelectedId(null)
    setActivePhoto(0)
    setStep('list')
    setConfirmedPricesState(null)
    setCustomCovers({})
    setSales({})
    setPhotosDropped(false)
    setSaveFailed(false)
    setLimitMessage(null)
    setRemaining(getRemainingAnalyses())
  }

  function setSale(itemId: string, patch: Partial<SaleRecord>) {
    setSales((prev) => {
      const cur = prev[itemId] ?? { status: 'pending', actualSalePrice: null }
      return { ...prev, [itemId]: { ...cur, ...patch } }
    })
  }

  function setCustomCover(itemId: string, dataUrl: string | null) {
    setCustomCovers((prev) => {
      const next = { ...prev }
      if (dataUrl) next[itemId] = dataUrl
      else delete next[itemId]
      return next
    })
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

  const hasWork = photos.length > 0 || analysis.started || list.items.length > 0

  return (
    <main className="mx-auto max-w-2xl px-4 py-6 sm:py-10">
      <h1 className="text-xl font-semibold">처분 물품 정리</h1>
      <p className="mt-1 text-sm text-ink-soft">
        매장 사진을 올리면 AI가 가구·집기 목록 초안을 만들어 드려요. 최종 목록과 가격은 직접 확정해요.
      </p>
      <p className="mt-2 text-xs text-ink-muted tabular">
        오늘 남은 분석 {remaining} / {DAILY_ANALYSIS_LIMIT}장 · 작업 내용은 이 브라우저에 자동 저장돼요
      </p>

      {photosDropped && (
        <p className="mt-3 rounded-lg bg-caution-50 px-3 py-2 text-sm text-caution-700">
          사진은 용량이 커서 이 브라우저에 저장하지 못했어요. 목록·가격·판매글·판매 상태는 저장돼요. 새로고침하면 사진은 다시 볼 수 없으니, 필요한 사진은 &apos;사진 저장&apos;으로 휴대폰에 저장해 두세요.
        </p>
      )}
      {saveFailed && (
        <p role="alert" className="mt-3 rounded-lg bg-loss-50 px-3 py-2 text-sm text-loss-700">
          작업 내용을 저장하지 못했어요. 브라우저 저장 공간이 가득 찼거나 개인정보 보호 모드일 수 있어요. 이 화면을 닫기 전에 판매글을 복사해 두세요.
        </p>
      )}
      {limitMessage && (
        <p role="alert" className="mt-3 rounded-lg bg-loss-50 px-3 py-2 text-sm text-loss-700">
          {limitMessage}
        </p>
      )}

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
              {remaining === 0
                ? '오늘 분석 횟수를 모두 썼어요'
                : photos.length > 0
                  ? `사진 ${photos.length}장 분석하기`
                  : '사진을 올리면 분석할 수 있어요'}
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
              retryDisabled={analysis.running || remaining === 0}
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
                customCovers={customCovers}
                onCustomCover={setCustomCover}
                sales={sales}
                onSale={setSale}
              />
            )}
          </>
        )}

        {hasWork && (
          <button
            type="button"
            onClick={clearAll}
            className="w-full rounded-xl border border-loss-500 py-3 text-sm font-semibold text-loss-600"
          >
            전체 삭제 (사진·결과·가격·판매글)
          </button>
        )}
      </div>
    </main>
  )
}
