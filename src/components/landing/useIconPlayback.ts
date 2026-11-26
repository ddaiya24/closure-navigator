'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.(REDUCED_MOTION).matches === true
}

/**
 * FeatureIcon 재생 상태.
 * - ref를 단 요소가 처음 화면에 40% 들어오면 한 번 재생한다 (IntersectionObserver, 그 뒤 관찰 중단)
 * - replay(): 처음 재생이 끝난 뒤 마우스를 올리거나 포커스가 갈 때 부른다. run이 바뀌면 부모가 아이콘을
 *   key={run}으로 새로 그려 시작 상태로 되돌리고, 두 프레임 뒤(시작 상태가 한 번 그려진 뒤) 다시 active로 바꾼다
 * - 움직임 줄이기 설정이면 replay는 아무것도 하지 않는다 (CSS가 항상 끝 상태로 보여 준다)
 * rAF는 재생을 시작할 때 두 번만 쓰고 계속 돌리지 않는다.
 */
export function useIconPlayback<T extends Element>() {
  const ref = useRef<T>(null)
  const seen = useRef(false)
  const [state, setState] = useState({ run: 0, active: false })

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const start = () => {
      seen.current = true
      setState((prev) => (prev.active ? prev : { ...prev, active: true }))
    }
    if (typeof IntersectionObserver === 'undefined') {
      start()
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect()
          start()
        }
      },
      { threshold: 0.4 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (state.run === 0 || state.active) return
    let second = 0
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setState((prev) => ({ ...prev, active: true })))
    })
    return () => {
      cancelAnimationFrame(first)
      cancelAnimationFrame(second)
    }
  }, [state])

  const replay = useCallback(() => {
    if (!seen.current || prefersReducedMotion()) return
    setState((prev) => ({ run: prev.run + 1, active: false }))
  }, [])

  return { ref, run: state.run, active: state.active, replay }
}
