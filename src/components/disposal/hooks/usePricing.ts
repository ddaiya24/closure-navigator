'use client'

import { useCallback, useRef, useState } from 'react'
import {
  getCachedSamples,
  normalizeQuery,
  saveCachedSamples,
  type PriceRequest,
  type PriceResponse,
  type PriceSample,
} from '@/lib/disposal'

export type SampleState =
  | { status: 'loading' }
  | { status: 'done'; samples: PriceSample[]; fromCache: boolean }
  | { status: 'error'; error: string }

async function requestSamples(searchQuery: string): Promise<PriceResponse> {
  try {
    const res = await fetch('/api/disposal/price', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ searchQuery } satisfies PriceRequest),
    })
    const data = (await res.json().catch(() => null)) as PriceResponse | null
    return data ?? { ok: false, error: `가격 서버가 응답하지 않았어요(${res.status}). 잠시 후 다시 검색하거나, 가격을 직접 입력해 주세요.` }
  } catch {
    return { ok: false, error: '서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 검색해 주세요.' }
  }
}

// 검색어별 가격 표본. 같은 검색어는 localStorage에 저장한 결과를 다시 쓴다(비용 절약).
export function usePricing() {
  const [samples, setSamples] = useState<Record<string, SampleState>>({})
  const inFlight = useRef(new Set<string>())

  const search = useCallback(async (query: string, force = false) => {
    const key = normalizeQuery(query)
    if (!key || inFlight.current.has(key)) return
    if (!force) {
      const cached = getCachedSamples(key)
      if (cached) {
        setSamples((prev) => ({ ...prev, [key]: { status: 'done', samples: cached, fromCache: true } }))
        return
      }
    }
    inFlight.current.add(key)
    setSamples((prev) => ({ ...prev, [key]: { status: 'loading' } }))
    const res = await requestSamples(query.trim())
    inFlight.current.delete(key)
    if (res.ok) saveCachedSamples(key, res.samples)
    setSamples((prev) => ({
      ...prev,
      [key]: res.ok ? { status: 'done', samples: res.samples, fromCache: false } : { status: 'error', error: res.error },
    }))
  }, [])

  /** 아직 결과가 없는 검색어만, 1개씩 차례로 찾는다 */
  const searchAll = useCallback(
    async (queries: string[]) => {
      const unique = [...new Set(queries.map(normalizeQuery).filter(Boolean))]
      for (const q of unique) await search(q)
    },
    [search],
  )

  const stateOf = useCallback((query: string) => samples[normalizeQuery(query)], [samples])

  return { stateOf, search, searchAll }
}
