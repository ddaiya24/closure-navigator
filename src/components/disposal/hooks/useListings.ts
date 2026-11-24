'use client'

import { useCallback, useRef, useState } from 'react'
import type { ListingItemInput, ListingRequest, ListingResponse } from '@/lib/disposal'

export type ListingState =
  | { status: 'loading' }
  | { status: 'done'; title: string; body: string }
  | { status: 'error'; error: string }

async function requestListing(item: ListingItemInput): Promise<ListingResponse> {
  try {
    const res = await fetch('/api/disposal/listing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item } satisfies ListingRequest),
    })
    const data = (await res.json().catch(() => null)) as ListingResponse | null
    return data ?? { ok: false, error: `판매글 서버가 응답하지 않았어요(${res.status}). 잠시 후 다시 만들어 주세요.` }
  } catch {
    return { ok: false, error: '서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 만들어 주세요.' }
  }
}

// 품목별 판매글 초안. 사용자가 제목·본문을 고칠 수 있다. initial은 저장해 둔 판매글
export function useListings(initial: Record<string, { title: string; body: string }> = {}) {
  const [listings, setListings] = useState<Record<string, ListingState>>(() =>
    Object.fromEntries(Object.entries(initial).map(([id, l]) => [id, { status: 'done' as const, ...l }])),
  )
  const inFlight = useRef(new Set<string>())
  // 한 번이라도 만들기를 요청한 품목. 자동 생성이 같은 품목을 다시 만들지 않게 한다
  // 저장해 둔 판매글이 있는 품목은 자동으로 다시 만들지 않는다
  const requested = useRef(new Set<string>(Object.keys(initial)))

  const generate = useCallback(async (itemId: string, input: ListingItemInput) => {
    if (inFlight.current.has(itemId)) return
    inFlight.current.add(itemId)
    requested.current.add(itemId)
    setListings((prev) => ({ ...prev, [itemId]: { status: 'loading' } }))
    const res = await requestListing(input)
    inFlight.current.delete(itemId)
    setListings((prev) => ({
      ...prev,
      [itemId]: res.ok ? { status: 'done', title: res.title, body: res.body } : { status: 'error', error: res.error },
    }))
  }, [])

  /** 아직 판매글이 없는 품목만 1개씩 차례로 만든다 */
  const generateMissing = useCallback(
    async (targets: { itemId: string; input: ListingItemInput }[]) => {
      for (const { itemId, input } of targets) {
        if (!requested.current.has(itemId)) await generate(itemId, input)
      }
    },
    [generate],
  )

  const edit = useCallback((itemId: string, patch: { title?: string; body?: string }) => {
    setListings((prev) => {
      const cur = prev[itemId]
      if (cur?.status !== 'done') return prev
      return { ...prev, [itemId]: { ...cur, ...patch } }
    })
  }, [])

  const reset = useCallback(() => {
    requested.current.clear()
    setListings({})
  }, [])

  return { listings, generate, generateMissing, edit, reset }
}
