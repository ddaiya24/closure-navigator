'use client'

import type { CSSProperties, ElementType, ReactNode } from 'react'
import { useReveal, useRevealGroup } from './useReveal'

/**
 * 화면에 들어올 때 한 번 떠오르며 나타나는 효과 (2026-12-03, 앱 공통).
 * 스타일은 src/app/motion.css의 .motion-reveal · .motion-group — 투명도 0→1, 16px 아래에서 0.45초.
 *
 * 숨김 상태가 남지 않게
 * - 서버 HTML·첫 그림은 'idle': CSS가 숨기지만 2초 뒤 무조건 보이게 하는 안전장치가 걸려 있다
 * - 브라우저에서 실행되면 'wait'(안전장치 해제) → 화면 아래 15% 선 안으로 들어오면 'shown' (한 번만)
 * - 스크립트가 꺼져 있거나 동작 줄이기 설정이면 CSS가 처음부터 숨기지 않는다
 * 서버와 첫 그림이 같은 값(idle)이라 hydration 경고가 나지 않는다.
 * 등장은 transition이 아니라 animation이라, 요소가 가진 hover 효과(transition)와 부딪치지 않는다.
 */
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
  /** 부모 태그 (기본 div) */
  as?: ElementType
  className?: string
  style?: CSSProperties
  /** 첫 자식의 지연 (ms) */
  baseDelay?: number
  id?: string
  'aria-label'?: string
  'aria-labelledby'?: string
}

export function RevealGroup({ children, as: Tag = 'div', className = '', baseDelay = 0, ...rest }: RevealGroupProps) {
  const ref = useRevealGroup<HTMLElement>(baseDelay)
  return (
    <Tag ref={ref} className={`motion-group ${className}`.trim()} data-reveal-group="idle" {...rest}>
      {children}
    </Tag>
  )
}
