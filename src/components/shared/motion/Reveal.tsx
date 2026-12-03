'use client'

import { Children, useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from 'react'
import { staggerDelay } from '@/lib/shared/motion'

/**
 * 화면에 들어올 때 한 번 떠오르며 나타나는 효과 (2026-12-03, 앱 공통).
 * 스타일은 src/app/motion.css의 .motion-reveal — 투명도 0→1, 16px 아래에서 0.45초.
 *
 * 숨김 상태가 남지 않게
 * - 서버 HTML·첫 그림은 data-reveal="idle": CSS가 숨기지만 2초 뒤 무조건 보이게 하는 안전장치가 걸려 있다
 * - 브라우저에서 실행되면 'wait'(안전장치 해제) → 15% 이상 보이면 'shown' (한 번만, 그 뒤 관찰 끝)
 * - 스크립트가 꺼져 있거나 동작 줄이기 설정이면 CSS가 처음부터 숨기지 않는다
 * 서버와 첫 그림이 같은 값(idle)이라 hydration 경고가 나지 않는다.
 */
export type RevealState = 'idle' | 'wait' | 'shown'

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
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect()
          setState('shown')
        }
      },
      { threshold: 0.15 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return { ref, state }
}

interface RevealProps {
  children: ReactNode
  /** 나타나기 전 기다리는 시간 (ms) */
  delay?: number
  /** 감싸는 태그 (기본 div). 목록이면 'li' */
  as?: ElementType
  className?: string
  style?: CSSProperties
}

export function Reveal({ children, delay = 0, as: Tag = 'div', className = '', style }: RevealProps) {
  const { ref, state } = useReveal<HTMLElement>()
  return (
    <Tag
      ref={ref}
      className={`motion-reveal ${className}`.trim()}
      data-reveal={state}
      style={{ ...style, '--motion-delay': `${delay}ms` } as CSSProperties}
    >
      {children}
    </Tag>
  )
}

interface RevealGroupProps {
  children: ReactNode
  /** 각 자식을 감싸는 태그 (기본 div) */
  itemAs?: ElementType
  /** 각 자식을 감싸는 요소의 클래스 (그리드·간격 유지용) */
  itemClassName?: string
  /** 첫 자식의 지연 (ms) */
  baseDelay?: number
}

/**
 * 자식들을 위에서부터 0.06초 간격으로 차례로 등장시킨다. 처음 6개까지만 간격을 주고 나머지는 바로.
 * 각 자식은 따로 화면에 들어올 때 나타나므로, 아래쪽은 스크롤할 때 나타난다.
 * 감싸는 요소가 하나씩 생기므로 부모가 grid·flex면 itemClassName으로 크기를 맞춘다.
 */
export function RevealGroup({ children, itemAs, itemClassName, baseDelay = 0 }: RevealGroupProps) {
  return (
    <>
      {Children.toArray(children)
        .filter(Boolean)
        .map((child, index) => (
          <Reveal key={(child as { key?: string }).key ?? index} as={itemAs} className={itemClassName} delay={staggerDelay(index, baseDelay)}>
            {child}
          </Reveal>
        ))}
    </>
  )
}
