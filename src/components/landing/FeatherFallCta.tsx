'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ROUTES } from '@/lib/shared/routes'
import s from './FeatherFallCta.module.css'
import { LineFeather } from './LineFeather'

interface FallingFeather {
  /** 가로 위치 (섹션 왼쪽에서) */
  left: string
  /** 넓은 화면 기준 폭(px). 좁은 화면은 70% */
  size: number
  /** 떨어지기 한 바퀴 시간(초). 약 14초 안팎으로 조금씩 달리 */
  duration: number
  /** 시작 지연(초). 음수라 페이지에 들어왔을 때 이미 떨어지는 중 */
  delay: number
  /** 흔들림 시작 지연(초, 음수) */
  swayDelay: number
  /** 가장 진할 때의 투명도 (버튼보다 튀지 않게 최대 0.8) */
  opacity: number
  /** 먼 깃털은 살짝 흐리게 (px) */
  blur?: number
  /** 좁은 화면(768px 미만)에서도 보일지 (4개만) */
  mobile?: boolean
  /** 움직임 줄이기 설정일 때 멈춘 채로 보일 깃털 (3개)과 그 자리 */
  still?: { top: string; rotate: number }
}

/**
 * 깃털 8개 (좁은 화면 4개). 색·속도·개수·크기를 바꾸려면 여기와 FeatherFallCta.module.css의 값을 고친다.
 * 가까운 깃털은 크고 진하게, 먼 깃털은 작고 흐리게(투명도 0.3~0.5, blur) 해서 원근감을 준다.
 */
const FEATHERS: readonly FallingFeather[] = [
  { left: '6%', size: 46, duration: 14, delay: -3, swayDelay: -0.4, opacity: 0.8, mobile: true, still: { top: '18%', rotate: -18 } },
  { left: '19%', size: 26, duration: 16, delay: -9, swayDelay: -2.1, opacity: 0.35, blur: 1 },
  { left: '31%', size: 38, duration: 13, delay: -6.5, swayDelay: -1.3, opacity: 0.6, mobile: true },
  { left: '45%', size: 22, duration: 15, delay: -12, swayDelay: -3, opacity: 0.3, blur: 1.2 },
  { left: '58%', size: 42, duration: 14.5, delay: -1, swayDelay: -0.9, opacity: 0.75, still: { top: '52%', rotate: 14 } },
  { left: '70%', size: 30, duration: 15.5, delay: -10.5, swayDelay: -2.6, opacity: 0.45, blur: 0.8, mobile: true },
  { left: '82%', size: 50, duration: 13.5, delay: -5, swayDelay: -1.7, opacity: 0.8, mobile: true, still: { top: '26%', rotate: 22 } },
  { left: '92%', size: 24, duration: 16.5, delay: -13.5, swayDelay: -0.2, opacity: 0.35, blur: 1 },
]

/** 섹션이 이만큼 보이면 버튼이 나타나기 시작 */
const REVEAL_THRESHOLD = 0.3
/** 자바스크립트가 늦게 실행돼도 이 시간이 지났으면 버튼은 이미 보이는 상태 (CSS 안전장치와 같은 값) */
const FALLBACK_MS = 2000

/**
 * 홈 맨 아래: 흰 선 깃털이 위에서 천천히 흔들리며 떨어지는 짙은 초록 배경 + '상황 진단 시작하기' 버튼 (2026-12-01).
 * - 깃털: 바깥 요소가 떨어지고(fall, translateY·opacity) 안쪽 SVG가 진자처럼 흔들린다(sway, rotate). 장식이라 aria-hidden, 클릭을 막지 않음
 * - 버튼: 섹션이 30% 보이면 0.6초 뒤 1.2초 동안 아래에서 16px 떠오르며 나타난다. 나타나기 전에는 visibility: hidden(누를 수도 초점도 안 감)
 *   자바스크립트가 끝내 실행되지 않아도 CSS가 2초 뒤 보이게 한다 (data-js가 없을 때만)
 * - 움직임 줄이기 설정: 깃털 3개만 멈춘 채 은은하게, 버튼은 처음부터
 */
export function FeatherFallCta() {
  const ref = useRef<HTMLElement>(null)
  /** 자바스크립트가 실행됨 (CSS 안전장치를 끄고 화면 진입으로 버튼을 보여 준다) */
  const [jsReady, setJsReady] = useState(false)
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    // 서버 HTML 단계의 안전장치를 넘겨받는다 (effect에서 한 번)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setJsReady(true)
    // 페이지가 열린 지 2초가 넘었으면 CSS 안전장치가 이미 버튼을 보여 줬으므로 그대로 보이게 둔다
    if (performance.now() >= FALLBACK_MS) {
      setRevealed(true)
      return
    }
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setRevealed(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect()
          setRevealed(true)
        }
      },
      { threshold: REVEAL_THRESHOLD },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <section
      ref={ref}
      className={s.section}
      aria-label="상황 진단 시작"
      data-js={jsReady ? 'ready' : undefined}
      data-revealed={revealed ? 'true' : 'false'}
    >
      <div className={s.box}>
        <div className={s.layer} aria-hidden="true">
          {FEATHERS.map((feather, i) => (
            <span
              key={i}
              className={`${s.fall} ${feather.mobile ? '' : s.desktopOnly} ${feather.still ? s.still : ''}`}
              style={
                {
                  left: feather.left,
                  '--size': `${feather.size}px`,
                  '--duration': `${feather.duration}s`,
                  '--delay': `${feather.delay}s`,
                  '--sway-delay': `${feather.swayDelay}s`,
                  '--feather-opacity': feather.opacity,
                  '--blur': feather.blur ? `blur(${feather.blur}px)` : 'none',
                  '--rest-top': feather.still?.top ?? '0',
                  '--rest-rotate': `${feather.still?.rotate ?? 0}deg`,
                } as CSSProperties
              }
            >
              <LineFeather className={s.sway} />
            </span>
          ))}
        </div>
        <Link href={ROUTES.roadmap} className={`hero-button px-8 py-4 text-[15px] ${s.cta}`}>
          상황 진단 시작하기
        </Link>
      </div>
    </section>
  )
}
