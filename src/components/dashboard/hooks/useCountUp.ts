'use client'

import { useEffect, useRef, useState } from 'react'
import { COUNT_UP_MS, countUpValue, shouldCountUp } from '@/lib/dashboard'

/** 이 세션에서 마지막으로 보여 준 숫자 (카드에 다시 들어왔을 때 0부터가 아니라 그 값부터 바뀌게) */
const LAST_SHOWN_KEY = 'closure-navigator:dashboard-counts:v1'

function readLastShown(): Record<string, number> {
  try {
    const data: unknown = JSON.parse(window.sessionStorage.getItem(LAST_SHOWN_KEY) ?? '{}')
    return data && typeof data === 'object' && !Array.isArray(data) ? (data as Record<string, number>) : {}
  } catch {
    return {}
  }
}

function saveLastShown(key: string, value: number) {
  try {
    window.sessionStorage.setItem(LAST_SHOWN_KEY, JSON.stringify({ ...readLastShown(), [key]: value }))
  } catch {
    // 기록하지 못해도 동작에는 문제없다 (다음에 0부터 셀 뿐)
  }
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * 숫자를 목표 값까지 0.8초 동안 끝으로 갈수록 느리게 올린다 (2026-12-01). 지금 보여 줄 값(소수일 수 있음)을 돌려준다.
 * - 처음: 이 세션에서 그 숫자를 본 적 없으면 0부터, 봤으면 마지막 값부터 (key로 구분, sessionStorage)
 * - 처음에는 delayMs(카드 등장 지연)만큼 기다렸다 시작. 나중에 값이 바뀌면 바로 지금 값에서 새 값으로
 * - 값이 0이거나 움직임 줄이기 설정이면 효과 없이 바로 최종 값
 * 데이터 준비 뒤에만(브라우저에서만) 그려지는 대시보드 카드에서 쓴다.
 */
export function useCountUp(target: number, { key, delayMs = 0, durationMs = COUNT_UP_MS }: { key: string; delayMs?: number; durationMs?: number }) {
  const [value, setValue] = useState(() => {
    const from = readLastShown()[key] ?? 0
    return shouldCountUp(from, target, prefersReducedMotion()) ? from : target
  })
  const valueRef = useRef(value)
  const firstRun = useRef(true)

  useEffect(() => {
    saveLastShown(key, target)
    const from = valueRef.current
    const wait = firstRun.current ? delayMs : 0
    firstRun.current = false
    let frame = 0
    const show = (next: number) => {
      valueRef.current = next
      setValue(next)
    }
    if (!shouldCountUp(from, target, prefersReducedMotion())) {
      // 바로 최종 값 (다음 프레임에 맞춘다)
      frame = requestAnimationFrame(() => show(target))
      return () => cancelAnimationFrame(frame)
    }
    let start: number | null = null
    const tick = (now: number) => {
      start ??= now
      const elapsed = now - start - wait
      show(countUpValue(from, target, elapsed, durationMs))
      if (elapsed < durationMs) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, key, delayMs, durationMs])

  return value
}
