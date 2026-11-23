'use client'

import { useCallback, useState } from 'react'
import type { AnalyzedItem, AnalyzeRequest, AnalyzeResponse } from '@/lib/disposal'
import type { Photo } from './usePhotos'

export type AnalysisResult =
  | { status: 'loading' }
  | { status: 'done'; items: AnalyzedItem[] }
  | { status: 'error'; error: string }

async function analyzePhoto(photo: Photo): Promise<AnalysisResult> {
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
    if (data?.ok) return { status: 'done', items: data.items }
    return {
      status: 'error',
      error: data?.error ?? `분석 서버가 응답하지 않았어요(${res.status}). 잠시 후 다시 시도해 주세요.`,
    }
  } catch {
    return { status: 'error', error: '서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.' }
  }
}

// 사진마다 /api/disposal/analyze를 따로 호출한다. 결과는 사진 id로 저장한다.
export function useAnalysis() {
  const [results, setResults] = useState<Record<string, AnalysisResult>>({})
  const [running, setRunning] = useState(false)

  const analyze = useCallback(async (photos: Photo[]) => {
    setRunning(true)
    setResults((prev) => {
      const next = { ...prev }
      for (const photo of photos) next[photo.id] = { status: 'loading' }
      return next
    })
    // 한 번에 몰아 보내면 요청 한도에 걸리기 쉬워 1장씩 보낸다
    for (const photo of photos) {
      const result = await analyzePhoto(photo)
      setResults((prev) => ({ ...prev, [photo.id]: result }))
    }
    setRunning(false)
  }, [])

  return { results, running, analyze }
}
