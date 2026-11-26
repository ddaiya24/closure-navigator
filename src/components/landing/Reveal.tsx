'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import s from './Reveal.module.css'

interface RevealProps {
  children: ReactNode
  /** 나타나기 전 기다리는 시간(ms). 같은 줄의 카드를 차례로 보여 줄 때 쓴다 */
  delay?: number
}

/**
 * 화면에 처음 들어올 때 한 번 나타나는 감싸개 (IntersectionObserver, 나타난 뒤 관찰 중단).
 * 움직임 줄이기 설정이면 CSS가 숨기지 않아 처음부터 보인다 (Reveal.module.css).
 */
export function Reveal({ children, delay = 0 }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    const el = ref.current
    // IntersectionObserver가 없는 오래된 브라우저는 CSS의 (scripting: enabled)도 몰라 처음부터 보인다
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect()
          setRevealed(true)
        }
      },
      // 화면 아래쪽 10%를 빼고 계산해, 카드가 조금 올라온 뒤에 나타나게 한다
      { threshold: 0.15, rootMargin: '0px 0px -10% 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      className={s.reveal}
      data-revealed={revealed ? 'true' : 'false'}
      style={{ '--reveal-delay': `${delay}ms` } as CSSProperties}
    >
      {children}
    </div>
  )
}
