'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ROUTES } from '@/lib/shared/routes'
import s from './FeatherFallCta.module.css'
import { Feather } from './Feather'
import { PaintedFeather } from './PaintedFeather'

/** 깃털 모양 두 가지 (각각 사진 한 장씩을 본떴다) */
const SHAPES = {
  /** ① 곧은 깃털 */
  straight: Feather,
  /** ② 붓으로 칠한 넓은 깃털 (비스듬히 누운 모양) */
  painted: PaintedFeather,
} as const

interface FallingFeather {
  shape: keyof typeof SHAPES
  /** 가로 위치 (섹션 왼쪽에서) */
  left: string
  /** 넓은 화면 기준 폭(px). 좁은 화면은 70%. 모양마다 가로세로 비율이 달라 폭으로 길이를 맞춘다 */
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
  /** 좁은 화면(768px 미만)에서도 보일지 (모양마다 5개씩 10개) */
  mobile?: boolean
  /** 움직임 줄이기 설정일 때 멈춘 채로 보일 깃털 (모양마다 1개씩 2개)과 그 자리 */
  still?: { top: string; rotate: number }
}

/**
 * 깃털 16개 = 두 모양 8개씩 번갈아 (좁은 화면 10개 = 5개씩). 모양이 나오는 비율을 같게 하려면 모양별 개수를 맞춘다.
 * 시작 지연(delay)을 0~14초에 고루 흩어 놓아 한꺼번에 몰려 떨어지지 않는다.
 * 색·속도·개수·크기를 바꾸려면 여기와 FeatherFallCta.module.css의 값을 고친다.
 * 가까운 깃털은 크고 진하게, 먼 깃털은 작고 흐리게(투명도 0.3~0.5, blur) 해서 원근감을 준다.
 */
const FEATHERS: readonly FallingFeather[] = [
  { shape: 'straight', left: '2%', size: 56, duration: 14, delay: -0.5, swayDelay: -0.4, opacity: 0.8, mobile: true, still: { top: '14%', rotate: -16 } },
  { shape: 'painted', left: '8%', size: 74, duration: 15.5, delay: -8.2, swayDelay: -2.6, opacity: 0.4, blur: 0.8 },
  { shape: 'straight', left: '15%', size: 32, duration: 15, delay: -11.6, swayDelay: -3, opacity: 0.3, blur: 1.2, mobile: true },
  { shape: 'painted', left: '20%', size: 112, duration: 13, delay: -4, swayDelay: -1.3, opacity: 0.65, mobile: true },
  { shape: 'straight', left: '28%', size: 44, duration: 13.5, delay: -13.2, swayDelay: -1.7, opacity: 0.55 },
  { shape: 'painted', left: '34%', size: 64, duration: 16, delay: -6.6, swayDelay: -2.1, opacity: 0.35, blur: 1, mobile: true },
  { shape: 'straight', left: '41%', size: 28, duration: 16.5, delay: -2.4, swayDelay: -0.2, opacity: 0.3, blur: 1.2 },
  { shape: 'painted', left: '46%', size: 96, duration: 14.5, delay: -9.8, swayDelay: -0.9, opacity: 0.7, mobile: true },
  { shape: 'straight', left: '53%', size: 52, duration: 14, delay: -5.4, swayDelay: -1.1, opacity: 0.75, mobile: true },
  { shape: 'painted', left: '59%', size: 60, duration: 15, delay: -12.6, swayDelay: -2.4, opacity: 0.38, blur: 1 },
  { shape: 'straight', left: '65%', size: 36, duration: 15.5, delay: -1.4, swayDelay: -2.8, opacity: 0.4, blur: 0.8, mobile: true },
  { shape: 'painted', left: '70%', size: 124, duration: 14, delay: -7.4, swayDelay: -0.6, opacity: 0.8, mobile: true, still: { top: '30%', rotate: 8 } },
  { shape: 'straight', left: '78%', size: 46, duration: 13, delay: -10.6, swayDelay: -1.9, opacity: 0.6 },
  { shape: 'painted', left: '83%', size: 68, duration: 16.5, delay: -3.2, swayDelay: -1.5, opacity: 0.42, blur: 0.8, mobile: true },
  { shape: 'straight', left: '90%', size: 34, duration: 15, delay: -12, swayDelay: -0.7, opacity: 0.35, blur: 1, mobile: true },
  { shape: 'painted', left: '92%', size: 88, duration: 13.5, delay: -8.9, swayDelay: -2.2, opacity: 0.6 },
]

/** 섹션이 이만큼 보이면 버튼이 나타나기 시작 */
const REVEAL_THRESHOLD = 0.3
/** 자바스크립트가 늦게 실행돼도 이 시간이 지났으면 버튼은 이미 보이는 상태 (CSS 안전장치와 같은 값) */
const FALLBACK_MS = 2000

/**
 * 홈 맨 아래: 흰 깃털이 위에서 천천히 흔들리며 떨어지는 짙은 초록 배경 + '상황 진단 시작하기' 버튼 (2026-12-01).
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
          {FEATHERS.map((feather, i) => {
            const Shape = SHAPES[feather.shape]
            return (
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
                <Shape className={s.sway} />
              </span>
            )
          })}
        </div>
        <Link href={ROUTES.roadmap} className={`hero-button px-8 py-4 text-[15px] ${s.cta}`}>
          상황 진단 시작하기
        </Link>
      </div>
    </section>
  )
}
