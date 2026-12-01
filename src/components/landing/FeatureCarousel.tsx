'use client'

import { ArrowLeft, ArrowRight, CalendarDays, Package, Route, Wallet, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { cardAngle, cardOpacity, counterRotation, easeOut, frontIndex, snapTheta, thetaForIndex } from '@/lib/landing/carousel'
import s from './FeatureCarousel.module.css'

interface Slide {
  key: string
  /** 화면 읽기 안내에 쓰는 기능 이름 */
  name: string
  label: string
  slogan: string
  text: string
  icon: LucideIcon
}

const SLIDES: readonly Slide[] = [
  {
    key: 'roadmap',
    name: '맞춤 로드맵',
    label: '01 · 맞춤 로드맵',
    slogan: '흩어진 폐업 절차, 내 순서대로 한 줄에',
    text: '흩어진 폐업 절차를 한곳에 모았어요. 업종, 임대 여부, 직원 유무만 답하면 나에게 필요한 일만 순서대로 정리해 드려요.',
    icon: Route,
  },
  {
    key: 'calendar',
    name: '마감 캘린더',
    label: '02 · 마감 캘린더',
    slogan: '규칙 말고, 날짜로 알려드려요',
    text: '규칙을 직접 계산할 필요 없어요. 폐업 예정일만 넣으면 모든 신고·신청 기한을 실제 날짜와 D-day로 캘린더에 모아 드려요.',
    icon: CalendarDays,
  },
  {
    key: 'finance',
    name: '재무·세금 시뮬레이터',
    label: '03 · 재무·세금 시뮬레이터',
    slogan: '닫기 전에, 남는 돈과 낼 세금부터',
    text: '보증금, 대출, 폐업 비용을 넣으면 폐업 후 남는 돈과 자금이 부족해지는 날을 미리 보여 드려요. 내 사업자 유형에 맞는 세금 신고 항목과 준비 서류도 함께 정리해 드려요.',
    icon: Wallet,
  },
  {
    key: 'disposal',
    name: '물품 정리',
    label: '04 · 물품 정리',
    slogan: '사진 한 장에서, 남는 돈까지',
    text: '매장 사진으로 처분할 집기 목록과 추천가를 만들어 드려요. 정리 후 얼마가 남는지까지 한 번에 확인할 수 있어요.',
    icon: Package,
  },
]

const COUNT = SLIDES.length
/** 고리 위 카드 간격 (도) */
const STEP = 360 / COUNT
/** 카드 폭의 이만큼을 끌면 한 칸(90도) 돈다 (좁은 화면에서도 같은 손 움직임으로 넘어가게) */
const DRAG_PER_STEP = 0.8
/** 끌기로 보는 최소 이동 (이보다 작으면 누르기) */
const DRAG_THRESHOLD = 6
/** 손을 뗀 뒤·점·화살표로 카드 자리에 맞춰 멈추는 시간 */
const SNAP_MS = 500
/** 손을 떼기 직전 속도를 잴 구간 */
const VELOCITY_WINDOW_MS = 100
/** 화면에 들어올 때 등장 간격: 위 섹션('Feather Close가 함께하는 일', Reveal)과 같은 0.09초 */
const REVEAL_STEP_MS = 90

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

function subscribeReducedMotion(callback: () => void) {
  const query = window.matchMedia(REDUCED_MOTION)
  query.addEventListener('change', callback)
  return () => query.removeEventListener('change', callback)
}

/** 동작 줄이기 설정 (서버 렌더링 때는 false → 브라우저에서 이어받은 뒤 맞춘다, hydration 불일치 없음) */
function useReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  )
}

interface DragState {
  pointerId: number
  startX: number
  startTheta: number
  /** 끌기 1px에 도는 각도 (카드 폭에서 계산) */
  degPerPx: number
  moved: boolean
  samples: { time: number; theta: number }[]
}

/**
 * 랜딩 '사장님을 위한, 맞춤 도우미' — 서비스 차별점 4가지를 3D 원형 고리에 올린 캐러셀 (2026-12-01).
 * - 고리 회전각(theta) 하나로 모든 카드의 위치·흐림을 계산한다 (src/lib/landing/carousel.ts)
 * - 끌기(마우스·터치, pointer 이벤트)로만 돈다. 손을 떼면 가장 가까운 카드 자리로 0.5초 감속하며 맞추고, 빠르게 넘기면 한 칸 더
 * - 점·좌우 화살표·좌우 방향키로도 돈다. 세로 스크롤은 막지 않는다 (touch-action: pan-y)
 * - 정면 카드만 짙은 초록. 차별점을 알리는 섹션이라 카드에 링크는 두지 않는다 (2026-12-01)
 * - 화면에 처음 들어오면 제목 → 정면 카드 → 양옆 카드 → 뒤 카드 → 점·화살표 순서로 떠오른다 (위 섹션과 같은 0.7초·0.09초 간격, 한 번만)
 * - 동작 줄이기 설정이면 3D 대신 2×2 격자(좁은 화면은 세로 목록), 등장 효과 없음
 */
export function FeatureCarousel() {
  const [theta, setTheta] = useState(0)
  const [dragging, setDragging] = useState(false)
  /** 화면 읽기 프로그램에 알릴 정면 카드 (돌기가 끝났을 때만 바꿔, 도는 동안 계속 읽지 않게) */
  const [announced, setAnnounced] = useState(0)
  const reduced = useReducedMotion()

  const thetaRef = useRef(0)
  /** 진행 중인 회전의 목표 (화살표를 빠르게 여러 번 눌러도 한 칸씩 쌓이게) */
  const targetRef = useRef(0)
  const frameRef = useRef(0)
  const dragRef = useRef<DragState | null>(null)
  const sectionRef = useRef<HTMLElement>(null)
  /** 화면에 들어와 등장 효과를 시작했는지 (서버 렌더링과 첫 화면은 false → 숨김은 CSS가 움직임 허용·스크립트 켜짐일 때만) */
  const [revealed, setRevealed] = useState(false)

  const front = frontIndex(theta, COUNT, STEP)

  useEffect(() => () => cancelAnimationFrame(frameRef.current), [])

  // 섹션이 화면에 들어오면 한 번 등장 (Reveal.tsx와 같은 기준: 15% 보이고 화면 아래 10%는 빼고 계산)
  useEffect(() => {
    const el = sectionRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect()
          setRevealed(true)
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -10% 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const show = (next: number) => {
    thetaRef.current = next
    setTheta(next)
  }

  const rotateTo = (target: number) => {
    cancelAnimationFrame(frameRef.current)
    targetRef.current = target
    const from = thetaRef.current
    const done = () => setAnnounced(frontIndex(target, COUNT, STEP))
    if (from === target || window.matchMedia(REDUCED_MOTION).matches) {
      show(target)
      done()
      return
    }
    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / SNAP_MS)
      show(from + (target - from) * easeOut(progress))
      if (progress < 1) frameRef.current = requestAnimationFrame(tick)
      else done()
    }
    frameRef.current = requestAnimationFrame(tick)
  }

  /** 다음(+1)·이전(-1) 카드. 다음 카드가 정면에 오려면 고리가 왼쪽으로(-) 돈다 */
  const step = (direction: 1 | -1) => {
    const base = Math.round(targetRef.current / STEP) * STEP
    rotateTo(base - direction * STEP)
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    cancelAnimationFrame(frameRef.current)
    const cardWidth = event.currentTarget.querySelector('article')?.offsetWidth || 300
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startTheta: thetaRef.current,
      degPerPx: STEP / (cardWidth * DRAG_PER_STEP),
      moved: false,
      samples: [{ time: event.timeStamp, theta: thetaRef.current }],
    }
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const dx = event.clientX - drag.startX
    if (!drag.moved) {
      if (Math.abs(dx) < DRAG_THRESHOLD) return
      drag.moved = true
      setDragging(true)
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    const next = drag.startTheta + dx * drag.degPerPx
    show(next)
    drag.samples.push({ time: event.timeStamp, theta: next })
    while (drag.samples.length > 2 && event.timeStamp - drag.samples[0].time > VELOCITY_WINDOW_MS) drag.samples.shift()
  }

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    dragRef.current = null
    if (!drag.moved) {
      // 끌지 않고 손을 뗀 경우: 멈춰 있던 회전을 원래 목표로 마저 맞춘다
      if (thetaRef.current !== targetRef.current) rotateTo(targetRef.current)
      return
    }
    setDragging(false)
    const first = drag.samples[0]
    const last = drag.samples[drag.samples.length - 1]
    const velocity = last.time > first.time ? (last.theta - first.theta) / (last.time - first.time) : 0
    rotateTo(snapTheta(thetaRef.current, velocity, STEP))
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      step(1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      step(-1)
    }
  }

  return (
    <section
      ref={sectionRef}
      className={s.section}
      data-revealed={revealed ? 'true' : 'false'}
      aria-roledescription="캐러셀"
      aria-labelledby="home-carousel-title"
    >
      <h2 id="home-carousel-title" className={`text-section-title-lg text-center ${s.appear}`}>
        사장님을 위한, 맞춤 도우미
      </h2>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`${announced + 1} / ${COUNT}, ${SLIDES[announced].name}`}
      </p>

      <div
        className={s.viewport}
        data-dragging={dragging ? 'true' : undefined}
        tabIndex={reduced ? undefined : 0}
        aria-label={reduced ? undefined : '카드 돌려 보기 (좌우 방향키)'}
        onKeyDown={reduced ? undefined : onKeyDown}
        onPointerDown={reduced ? undefined : onPointerDown}
        onPointerMove={reduced ? undefined : onPointerMove}
        onPointerUp={reduced ? undefined : endDrag}
        onPointerCancel={reduced ? undefined : endDrag}
      >
        <div className={s.ring}>
          {SLIDES.map((slide, i) => {
            const angle = cardAngle(i, theta, STEP)
            const isFront = !reduced && i === front
            const Icon = slide.icon
            return (
              <article
                key={slide.key}
                role="group"
                aria-roledescription="슬라이드"
                aria-label={`${i + 1} / ${COUNT}, ${slide.name}`}
                // 3D에서는 정면 카드만 화면 읽기 프로그램이 읽게 (나머지는 뒤·옆으로 돌아가 있음)
                aria-hidden={!reduced && i !== front ? true : undefined}
                className={`${s.card} ${isFront ? s.front : ''}`}
                style={
                  {
                    '--angle': `${angle}deg`,
                    '--counter': `${counterRotation(angle)}deg`,
                    '--card-opacity': cardOpacity(angle),
                    // 등장 순서: 정면(1) → 양옆(2) → 뒤(3), 제목이 0
                    '--reveal-delay': `${(Math.round(Math.abs(angle) / STEP) + 1) * REVEAL_STEP_MS}ms`,
                  } as CSSProperties
                }
              >
                <span className={s.face} aria-hidden="true" />
                <span className={s.icon} aria-hidden="true">
                  <Icon size={22} strokeWidth={1.75} />
                </span>
                <p className={s.label}>{slide.label}</p>
                <h3 className={s.slogan}>{slide.slogan}</h3>
                <p className={s.text}>{slide.text}</p>
                <span className={s.veil} aria-hidden="true" />
              </article>
            )
          })}
        </div>
      </div>

      <div className={`${s.controls} ${s.appear}`} style={{ '--reveal-delay': `${4 * REVEAL_STEP_MS}ms` } as CSSProperties}>
        <button type="button" className={s.arrow} aria-label="이전 카드" onClick={() => step(-1)}>
          <ArrowLeft size={20} strokeWidth={2} aria-hidden="true" />
        </button>
        <div className={s.dots}>
          {SLIDES.map((slide, i) => (
            <button
              key={slide.key}
              type="button"
              className={s.dot}
              aria-label={`${i + 1}번째 카드: ${slide.name}`}
              aria-current={i === front ? 'true' : undefined}
              onClick={() => rotateTo(thetaForIndex(i, targetRef.current, STEP))}
            />
          ))}
        </div>
        <button type="button" className={s.arrow} aria-label="다음 카드" onClick={() => step(1)}>
          <ArrowRight size={20} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}
