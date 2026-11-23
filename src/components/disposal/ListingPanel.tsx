'use client'

import { useEffect, useState, type ChangeEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  buildSaleDraft,
  COMMUNITY_NEW_DRAFT_PATH,
  CROP_MARGIN,
  LISTING_BODY_MAX,
  LISTING_TITLE_MAX,
  saveSaleDraft,
  type DetectedItem,
  type ListingItemInput,
} from '@/lib/disposal'
import type { ListingState } from './hooks/useListings'
import type { Photo } from './hooks/usePhotos'
import { cropRect, pickCropBoxes } from './utils/geometry'
import { cropImage, dataUrlToBlob, resizeImage } from './utils/image'
import { copyText, safeFileName, savePhoto } from './utils/share'

interface ListingPanelProps {
  items: DetectedItem[]
  photos: Photo[]
  prices: Record<string, number>
  listings: Record<string, ListingState>
  onGenerate: (itemId: string, input: ListingItemInput) => void
  onGenerateMissing: (targets: { itemId: string; input: ListingItemInput }[]) => void
  onEdit: (itemId: string, patch: { title?: string; body?: string }) => void
}

function toInput(item: DetectedItem, unitPrice: number): ListingItemInput {
  return {
    name: item.name,
    category: item.category,
    quantity: item.quantity,
    material: item.material,
    conditionScore: item.conditionScore,
    conditionReason: item.conditionReason,
    unitPrice,
  }
}

// 품목별 판매글 초안과 대표 사진. 복사·사진 저장·커뮤니티에 올리기.
export function ListingPanel({ items, photos, prices, listings, onGenerate, onGenerateMissing, onEdit }: ListingPanelProps) {
  const router = useRouter()
  // 박스로 자동으로 자른 사진(없으면 null)
  const [covers, setCovers] = useState<Record<string, string | null>>({})
  // 사용자가 직접 넣거나 바꾼 사진. 있으면 자동 사진 대신 쓴다
  const [customCovers, setCustomCovers] = useState<Record<string, string>>({})
  const [loadingCover, setLoadingCover] = useState<Record<string, boolean>>({})
  const [notice, setNotice] = useState<Record<string, { text: string; error?: boolean }>>({})

  // 들어오면 아직 없는 판매글을 1개씩 만든다
  useEffect(() => {
    onGenerateMissing(items.map((item) => ({ itemId: item.id, input: toInput(item, prices[item.id]) })))
  }, [items, prices, onGenerateMissing])

  // 대표 사진: 박스 영역 + 여백 10%로 자른다
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const next: Record<string, string | null> = {}
      for (const item of items) {
        const picked = pickCropBoxes(item)
        const photo = picked ? photos[picked.photoIndex] : undefined
        const rect = picked && photo ? cropRect(picked.boxes, photo.width, photo.height, CROP_MARGIN) : null
        try {
          next[item.id] = photo && rect ? await cropImage(photo.dataUrl, rect) : null
        } catch {
          next[item.id] = null
        }
      }
      if (!cancelled) setCovers(next)
    })()
    return () => {
      cancelled = true
    }
  }, [items, photos])

  function say(itemId: string, text: string, error = false) {
    setNotice((prev) => ({ ...prev, [itemId]: { text, error } }))
  }

  async function handleCopy(itemId: string, title: string, body: string) {
    const ok = await copyText(`${title}\n\n${body}`)
    say(itemId, ok ? '제목과 본문을 복사했어요.' : '복사하지 못했어요. 글을 길게 눌러 직접 복사해 주세요.', !ok)
  }

  const coverOf = (itemId: string) => customCovers[itemId] ?? covers[itemId]

  async function handlePickPhoto(itemId: string, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // 같은 사진을 다시 고를 수 있도록 값을 비운다
    event.target.value = ''
    if (!file) return
    setLoadingCover((prev) => ({ ...prev, [itemId]: true }))
    try {
      // 업로드 사진과 같은 방식으로 줄인다(긴 변 1568px, EXIF 회전 반영)
      const resized = await resizeImage(file)
      setCustomCovers((prev) => ({ ...prev, [itemId]: resized.dataUrl }))
      say(itemId, '대표 사진을 바꿨어요.')
    } catch {
      say(itemId, '사진을 열지 못했어요. JPG나 PNG 사진으로 다시 골라 주세요.', true)
    } finally {
      setLoadingCover((prev) => ({ ...prev, [itemId]: false }))
    }
  }

  function resetCover(itemId: string) {
    setCustomCovers((prev) => {
      const next = { ...prev }
      delete next[itemId]
      return next
    })
    say(itemId, covers[itemId] ? '자동으로 자른 사진으로 되돌렸어요.' : '직접 넣은 사진을 뺐어요.')
  }

  async function handleSavePhoto(item: DetectedItem) {
    const cover = coverOf(item.id)
    if (!cover) return
    try {
      const result = await savePhoto(await dataUrlToBlob(cover), safeFileName(item.name))
      if (result === 'downloaded') say(item.id, '사진을 내려받았어요. 안 보이면 사진을 길게 눌러 저장해 주세요.')
      if (result === 'shared') say(item.id, '사진을 저장하거나 공유했어요.')
    } catch {
      say(item.id, '사진을 저장하지 못했어요. 사진을 길게 눌러 저장해 주세요.', true)
    }
  }

  function handleCommunity(itemId: string, title: string, body: string) {
    // 사진 저장소가 없어 images는 빈 배열로 보낸다(CLAUDE.md 다른 기능과의 연동)
    const ok = saveSaleDraft(buildSaleDraft(title, body, []))
    if (!ok) {
      say(itemId, '초안을 저장하지 못했어요. 브라우저 저장 공간을 확인하거나 복사하기로 옮겨 주세요.', true)
      return
    }
    router.push(COMMUNITY_NEW_DRAFT_PATH)
  }

  return (
    <section className="rounded-[var(--radius-card)] bg-card p-4 shadow-sm sm:p-5">
      <h2 className="text-base font-bold">판매글 만들기</h2>
      <p className="mt-1 text-sm text-ink-soft">
        AI가 쓴 초안이에요. 내용을 확인하고 고친 뒤 복사하거나 커뮤니티 판매 게시판에 올려 주세요.
      </p>

      <ul className="mt-4 space-y-4">
        {items.map((item) => {
          const state = listings[item.id]
          const cover = coverOf(item.id)
          const custom = customCovers[item.id] !== undefined
          const msg = notice[item.id]
          const price = prices[item.id]
          return (
            <li key={item.id} className="rounded-xl border border-line p-3">
              <div className="flex gap-3">
                <div className="size-24 shrink-0 overflow-hidden rounded-lg bg-surface">
                  {cover ? (
                    <img src={cover} alt={`${item.name} 대표 사진`} className="size-full object-cover" />
                  ) : (
                    <div className="flex size-full items-center justify-center p-1 text-center text-[11px] text-ink-muted">
                      {loadingCover[item.id] ? '사진 줄이는 중' : cover === null ? '사진 없음' : '사진 만드는 중'}
                    </div>
                  )}
                </div>
                <div className="min-w-0 text-sm">
                  <p className="font-semibold">{item.name}</p>
                  <p className="text-ink-muted tabular">
                    {item.quantity}개 · 1개 {price.toLocaleString('ko-KR')}원 · 상태 {item.conditionScore}점
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
                    <label
                      className={`cursor-pointer rounded-lg border border-line px-2.5 py-1.5 ${loadingCover[item.id] ? 'pointer-events-none opacity-40' : ''}`}
                    >
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        disabled={loadingCover[item.id]}
                        onChange={(e) => handlePickPhoto(item.id, e)}
                      />
                      {cover ? '사진 바꾸기' : '사진 넣기'}
                    </label>
                    {custom && (
                      <button type="button" onClick={() => resetCover(item.id)} className="text-ink-muted underline">
                        {covers[item.id] ? '자동 사진으로' : '사진 빼기'}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {state?.status === 'loading' && <p className="mt-3 text-sm text-ink-muted">판매글을 쓰는 중…</p>}
              {state?.status === 'error' && (
                <div role="alert" className="mt-3 rounded-lg bg-loss-50 px-3 py-2 text-sm text-loss-700">
                  <p>{state.error}</p>
                  <button
                    type="button"
                    onClick={() => onGenerate(item.id, toInput(item, price))}
                    className="mt-1 font-semibold underline"
                  >
                    다시 만들기
                  </button>
                </div>
              )}

              {state?.status === 'done' && (
                <>
                  <label className="mt-3 block text-xs text-ink-soft">
                    제목 ({Array.from(state.title).length}/{LISTING_TITLE_MAX})
                    <input
                      type="text"
                      value={state.title}
                      maxLength={LISTING_TITLE_MAX}
                      onChange={(e) => onEdit(item.id, { title: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-line bg-card px-3 py-2 text-base text-ink"
                    />
                  </label>
                  <label className="mt-2 block text-xs text-ink-soft">
                    본문
                    <textarea
                      value={state.body}
                      maxLength={LISTING_BODY_MAX}
                      rows={9}
                      onChange={(e) => onEdit(item.id, { body: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-line bg-card px-3 py-2 text-sm leading-relaxed text-ink"
                    />
                  </label>

                  <div className="mt-2 grid grid-cols-3 gap-2 text-sm font-semibold">
                    <button
                      type="button"
                      onClick={() => handleCopy(item.id, state.title, state.body)}
                      className="rounded-lg border border-line px-2 py-2.5"
                    >
                      복사하기
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSavePhoto(item)}
                      disabled={!cover}
                      className="rounded-lg border border-line px-2 py-2.5 disabled:opacity-40"
                    >
                      사진 저장
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCommunity(item.id, state.title, state.body)}
                      disabled={!state.title.trim() || !state.body.trim()}
                      className="rounded-lg bg-brand-600 px-2 py-2.5 text-white disabled:bg-line disabled:text-ink-muted"
                    >
                      커뮤니티에 올리기
                    </button>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <p className={`text-xs ${msg?.error ? 'text-loss-700' : 'text-gain-700'}`} role="status">
                      {msg?.text ?? (cover === null ? "대표 사진이 없어요. '사진 넣기'로 직접 넣을 수 있어요." : '')}
                    </p>
                    <button
                      type="button"
                      onClick={() => onGenerate(item.id, toInput(item, price))}
                      className="shrink-0 text-xs text-ink-muted underline"
                    >
                      다시 만들기
                    </button>
                  </div>
                </>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
