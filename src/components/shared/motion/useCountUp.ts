'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import { COUNT_UP_MS, countUpValue, prefersReducedMotion, shouldCountUp } from '@/lib/shared/motion'

/**
 * 이번 페이지 불러오기에서 마지막으로 보여 준 숫자 (모듈 변수, 2026-12-01).
 * 앱 안에서 다른 페이지에 갔다 돌아오면 0부터가 아니라 그 값부터 바뀌고, 새로고침하면 비워져 0부터 다시 센다.
 */
const lastShown = new Map<string, number>()

/**
 * 숫자를 목표 값까지 0.8초 동안 끝으로 갈수록 느리게 올린다. 지금 보여 줄 값(소수일 수 있음)을 돌려준다.
 * (2026-12-01 대시보드, 2026-12-03 앱 공통으로 옮김)
 * - 처음: 이번 페이지 불러오기에서 그 숫자를 본 적 없으면(첫 방문·새로고침) 0부터, 봤으면 마지막 값부터 (key로 구분)
 * - 처음에는 delayMs(등장 지연)만큼 기다렸다 시작. 나중에 값이 바뀌면 0부터가 아니라 지금 값에서 새 값으로
 * - 값이 0이거나 동작 줄이기 설정이면 효과 없이 바로 최종 값
 * - hydration 안전: 서버 HTML과 첫 그림은 최종 값. 브라우저가 화면에 그리기 직전(useLayoutEffect)에 시작 값으로 바꿔
 *   깜빡임 없이 센다. 스크립트가 안 돌면 최종 값이 그대로 보인다
 */
export function useCountUp(target: number, { key, delayMs = 0, durationMs = COUNT_UP_MS }: { key: string; delayMs?: number; durationMs?: number }) {
  const [value, setValue] = useState(target)
  const valueRef = useRef<number | null>(null)
  const firstRun = useRef(true)

  useLayoutEffect(() => {
    const from = valueRef.current ?? lastShown.get(key) ?? 0
    lastShown.set(key, target)
    const wait = firstRun.current ? delayMs : 0
    firstRun.current = false
    let frame = 0
    const show = (next: number) => {
      valueRef.current = next
      setValue(next)
    }
    if (!shouldCountUp(from, target, prefersReducedMotion())) {
      show(target)
      return
    }
    show(from)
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
