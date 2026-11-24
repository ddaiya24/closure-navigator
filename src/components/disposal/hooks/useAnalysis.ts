'use client'

import { useCallback, useState } from 'react'
import type { AnalyzedItem, AnalyzeRequest, AnalyzeResponse } from '@/lib/disposal'
import type { Photo } from './usePhotos'

export type AnalysisStatus =
  | { status: 'loading' }
  | { status: 'done'; count: number }
  | { status: 'error'; error: string }

type Outcome = { ok: true; items: AnalyzedItem[] } | { ok: false; error: string }

async function requestAnalysis(photo: Photo): Promise<Outcome> {
  const payload: AnalyzeRequest = {
    image: photo.base64,
    mediaType: photo.mediaType,
    width: photo.width,
    height: photo.height,
  }
  try {
    const res = await fetch('/api/disposal/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = (await res.json().catch(() => null)) as AnalyzeResponse | null
    if (data?.ok) return data
    return { ok: false, error: data?.error ?? `분석 서버가 응답하지 않았어요(${res.status}). 잠시 후 다시 시도해 주세요.` }
  } catch {
    return { ok: false, error: '서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.' }
  }
}

type OnItems = (photoIndex: number, items: AnalyzedItem[]) => void

// 사진마다 /api/disposal/analyze를 따로, 1장씩 호출한다. 상태는 사진 id로 저장한다.
export function useAnalysis(initial: Record<string, AnalysisStatus> = {}) {
  const [statuses, setStatuses] = useState<Record<string, AnalysisStatus>>(initial)
  const [running, setRunning] = useState(0)

  const run = useCallback(async (targets: { photo: Photo; index: number }[], onItems: OnItems) => {
    setRunning((n) => n + 1)
    setStatuses((prev) => {
      const next = { ...prev }
      for (const { photo } of targets) next[photo.id] = { status: 'loading' }
      return next
    })
    for (const { photo, index } of targets) {
      const outcome = await requestAnalysis(photo)
      if (outcome.ok) onItems(index, outcome.items)
      setStatuses((prev) => ({
        ...prev,
        [photo.id]: outcome.ok ? { status: 'done', count: outcome.items.length } : { status: 'error', error: outcome.error },
      }))
    }
    setRunning((n) => n - 1)
  }, [])

  const reset = useCallback(() => setStatuses({}), [])

  return { statuses, running: running > 0, started: Object.keys(statuses).length > 0, run, reset }
}
