'use client'

import { useEffect, useState } from 'react'
import { MOTION, prefersReducedMotion } from '@/lib/shared/motion'

/**
 * 닫힘 효과를 위해 값이 사라진 뒤에도 잠깐(기본 0.2초) 마지막 값을 남긴다 (2026-12-03, 모달·상세 패널용).
 *   const presence = useExitPresence(openItem, { key: (item) => item.id })
 *   {presence.value && <Modal exiting={presence.exiting} ...>{presence.value.title}</Modal>}
 * - value가 있으면 그대로(최신 값) 돌려주고, null·false·undefined가 되면 exitMs 동안 마지막 값 + exiting: true
 * - 다른 값(다른 key)으로 바로 바뀌면 닫힘 효과 없이 새 값 (창 내용 교체)
 * - key: 그릴 때마다 새 객체가 오는 값(목록에서 찾은 항목 등)은 같은 항목인지 알 수 있게 꼭 넘긴다. 없으면 값 자체로 비교
 * - 동작 줄이기 설정이면 짧게(120ms)만 남겨 CSS 페이드가 끝나게 한다
 */
export function useExitPresence<T>(
  value: T | null | false | undefined,
  { exitMs = MOTION.dialogOutMs, key }: { exitMs?: number; key?: (value: T) => unknown } = {},
) {
  const current = value || null
  const currentKey = current === null ? null : key ? key(current) : current
  const [last, setLast] = useState<{ key: unknown; value: T } | null>(null)

  // 열린 항목이 바뀔 때만 기억해 둔다 (같은 key면 다시 저장하지 않아 다시 그리기가 반복되지 않는다)
  if (current !== null && (last === null || !Object.is(last.key, currentKey))) setLast({ key: currentKey, value: current })

  const exiting = current === null && last !== null

  useEffect(() => {
    if (!exiting) return
    const timer = window.setTimeout(() => setLast(null), prefersReducedMotion() ? Math.min(exitMs, 120) : exitMs)
    return () => window.clearTimeout(timer)
  }, [exiting, exitMs])

  return { value: current ?? last?.value ?? null, exiting }
}
