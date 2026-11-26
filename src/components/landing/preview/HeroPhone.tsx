'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useHeroEntrance } from '../heroEntranceContext'
import { PhoneFrame } from './PhoneFrame'
import type { PreviewContent } from './previewContent'
import { LOOP_REST_MS, PREVIEW_SCRIPT, STILL_SCENE_INDEX } from './previewScript'
import { initialPreviewState } from './previewState'
import { ProductPreview } from './ProductPreview'
import { usePreviewPlayer } from './usePreviewPlayer'

/** 스크롤 패럴랙스: 폰이 위로 최대 40px (스크롤 500px에서 최대) */
const PARALLAX_MAX = 40
const PARALLAX_RATE = 0.08

/**
 * 홈 머리 띠의 '휴대폰 화면 속 제품 미리보기'. 내용(content)은 서버에서 previewContent.ts로 만들어 넘긴다.
 * - 등장: 바깥 래퍼가 아래에서 올라온다 (heroEntrance.css). 끝나면(animationend) 장면 재생 시작
 * - 패럴랙스: 안쪽 래퍼에 따로 적용해 등장 transform과 겹치지 않게 한다 (움직임 줄이기면 고정)
 * - 폰은 장식(aria-hidden)이고, 화면 읽기 프로그램에는 숨김 문장 하나로 설명한다
 * - 멈추기/재생 버튼과 '예시 화면' 라벨은 넓은 화면에서 폰 오른쪽 옆, 좁은 화면에서 폰 위 오른쪽
 *   (폰 아래 30%는 다음 섹션에 가려지므로 그 바깥에 둔다)
 */
export function HeroPhone({ content }: { content: PreviewContent }) {
  const { skipped, markSeen } = useHeroEntrance()
  const [entered, setEntered] = useState(false)
  const enterRef = useRef<HTMLDivElement>(null)
  const parallaxRef = useRef<HTMLDivElement>(null)

  const initial = useMemo(() => initialPreviewState(content, PREVIEW_SCRIPT), [content])
  const { ref, state, playing, animated, play, pause } = usePreviewPlayer<HTMLDivElement>({
    script: PREVIEW_SCRIPT,
    initial,
    restMs: LOOP_REST_MS,
    stillIndex: STILL_SCENE_INDEX,
    ready: skipped || entered,
  })

  const finishEntrance = useCallback(() => {
    setEntered(true)
    markSeen()
  }, [markSeen])

  // JS가 늦게 와 등장이 이미 끝났거나, 움직임 줄이기라 애니메이션이 없을 때도 재생을 시작하도록
  useEffect(() => {
    const el = enterRef.current
    if (!el || skipped) return
    let cancelled = false
    Promise.all((el.getAnimations?.() ?? []).map((a) => a.finished))
      .then(() => {
        if (!cancelled) finishEntrance()
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [skipped, finishEntrance])

  // 스크롤 패럴랙스 (requestAnimationFrame으로 스크롤 한 번에 한 번만 계산)
  useEffect(() => {
    const el = parallaxRef.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    const update = () => {
      frame = 0
      const y = Math.min(PARALLAX_MAX, Math.max(0, window.scrollY * PARALLAX_RATE))
      el.style.transform = `translate3d(0, ${-y}px, 0)`
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div className="relative mx-auto mt-14 w-[260px] md:mt-16 md:w-[300px]">
      {/* 원호: 중심이 폰 뒤. -z-10 + 부모 isolate로 글자·버튼보다 아래 층 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[48%] left-1/2 -z-10 size-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-hero-arc md:size-[900px]"
      />
      <p className="sr-only">휴대폰 화면에서 폐업 로드맵의 할 일이 하나씩 완료되고 맞춤 지원제도가 추천되는 예시</p>

      <div
        ref={enterRef}
        className="hero-phone-enter relative"
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget) finishEntrance()
        }}
      >
        <div ref={parallaxRef} className="relative will-change-transform">
          <div ref={ref}>
            <PhoneFrame>
              <ProductPreview content={content} state={state} />
            </PhoneFrame>
          </div>

          <div className="absolute right-0 bottom-full mb-3 flex items-center gap-2 md:top-[38%] md:right-auto md:bottom-auto md:left-full md:mb-0 md:ml-6 md:flex-col md:items-start">
            <span className="rounded-full border border-on-hero-muted px-2.5 py-0.5 text-[11px] leading-4 whitespace-nowrap text-on-hero-muted">
              예시 화면
            </span>
            {animated && (
              <button
                type="button"
                onClick={playing ? pause : play}
                aria-label={playing ? '예시 화면 움직임 멈추기' : '예시 화면 움직임 재생'}
                className="app-focus inline-flex min-h-8 items-center rounded-full border border-on-hero-muted px-3.5 font-display text-[12px] font-semibold whitespace-nowrap text-on-hero-muted transition-colors hover:bg-hero-arc hover:text-white"
              >
                {playing ? '멈추기' : '재생'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
