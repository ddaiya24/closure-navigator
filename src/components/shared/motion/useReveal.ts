'use client'

import { useEffect, useRef, useState } from 'react'
import { staggerDelay } from '@/lib/shared/motion'

/**
 * 화면에 들어올 때 한 번 떠오르며 나타나게 하는 훅 (2026-12-03, 앱 공통). 컴포넌트는 Reveal.tsx.
 * 스타일은 src/app/motion.css의 .motion-reveal · .motion-group
 */
export type RevealState = 'idle' | 'wait' | 'shown'

/** 요소의 위쪽이 화면 아래 15% 선을 넘어 들어오면 나타난다 (아주 긴 요소도 확실히 나타나게 비율 대신 선을 쓴다) */
const OBSERVER_OPTIONS: IntersectionObserverInit = { rootMargin: '0px 0px -15% 0px', threshold: 0 }

export function useReveal<T extends Element>() {
  const ref = useRef<T>(null)
  const [state, setState] = useState<RevealState>('idle')

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setState('shown')
      return
    }
    setState('wait')
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect()
        setState('shown')
      }
    }, OBSERVER_OPTIONS)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return { ref, state }
}

/**
 * 직접 자식들을 위에서부터 0.06초 간격으로 차례로 등장시키는 부모 (처음 6개까지만 간격, 나머지는 바로).
 * 자식마다 따로 화면에 들어올 때 나타나므로 아래쪽은 스크롤할 때 나타난다.
 * 자식을 감싸는 요소를 더 만들지 않아 grid·flex·간격이 그대로다 (부모 자체가 이 컴포넌트의 태그).
 * - 처음 그릴 때 있던 자식만 효과를 받는다. 나중에 추가된 자식은 바로 보인다
 *   (데이터를 받은 뒤 다시 효과를 주려면 key를 바꿔 다시 그린다)
 */
export function useRevealGroup<T extends HTMLElement>(baseDelay = 0) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const group = ref.current
    if (!group) return
    if (typeof IntersectionObserver === 'undefined') {
      group.dataset.revealGroup = 'done'
      return
    }
    const children = Array.from(group.children) as HTMLElement[]
    children.forEach((child, index) => {
      child.dataset.reveal = 'wait'
      child.style.setProperty('--motion-delay', `${staggerDelay(index, baseDelay)}ms`)
    })
    group.dataset.revealGroup = 'active'
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        ;(entry.target as HTMLElement).dataset.reveal = 'shown'
        observer.unobserve(entry.target)
      }
    }, OBSERVER_OPTIONS)
    children.forEach((child) => observer.observe(child))
    return () => observer.disconnect()
  }, [baseDelay])
  return ref
}

