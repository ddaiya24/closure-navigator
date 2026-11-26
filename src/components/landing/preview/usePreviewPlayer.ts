'use client'

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { PreviewScene } from './previewScript'
import { applyScene, stateAtScene, type PreviewState } from './previewState'

interface PlayerOptions {
  script: readonly PreviewScene[]
  initial: PreviewState
  /** 마지막 장면 뒤 쉬는 시간(ms) */
  restMs: number
  /** 움직임 줄이기 설정에서 보여 줄 장면 번호 (이 장면까지 적용한 정지 화면) */
  stillIndex: number
  /** false인 동안은 첫 상태로 멈춰 있는다 (예: 폰 등장 애니메이션이 끝나기 전) */
  ready: boolean
}

export interface PreviewPlayer<T extends Element> {
  /** 화면에 보일 때만 재생하도록 관찰할 요소 */
  ref: React.RefObject<T | null>
  state: PreviewState
  /** 사용자가 멈추지 않았는지 (화면 밖 일시정지와는 별개) */
  playing: boolean
  /** 움직이는 재생이 가능한지 (움직임 줄이기·장면 고정이면 false → 멈춤 버튼 숨김) */
  animated: boolean
  /** 개발 모드 ?previewScene 장면 번호 (없으면 null) */
  devScene: number | null
  play: () => void
  pause: () => void
  restart: () => void
}

/**
 * 장면 목록을 시간에 따라 재생해 현재 상태를 돌려준다.
 * - ready가 true가 된 뒤부터 재생. 마지막 장면 뒤 restMs 쉬고 처음 상태로 돌아가 반복
 * - 화면 밖(IntersectionObserver)이거나 탭이 숨겨지면(document.hidden) 일시정지, 돌아오면 이어서
 * - 움직임 줄이기 설정이면 재생하지 않고 stillIndex 장면까지 적용한 정지 화면
 * - 개발 모드에서만 주소에 ?previewScene=3 을 주면 장면 0~3번을 적용한 상태로 멈춘다
 * 타이머는 다음 장면까지 setTimeout 하나만 건다 (프레임마다 돌지 않는다).
 */
export function usePreviewPlayer<T extends Element>({
  script,
  initial,
  restMs,
  stillIndex,
  ready,
}: PlayerOptions): PreviewPlayer<T> {
  const ref = useRef<T>(null)
  const reduced = useSyncExternalStore(subscribeReducedMotion, readReducedMotion, () => false)
  const devScene = useSyncExternalStore(noopSubscribe, readDevScene, () => null)

  const [state, setState] = useState(initial)
  const [userPlaying, setUserPlaying] = useState(true)
  const [onScreen, setOnScreen] = useState(false)
  const [tabVisible, setTabVisible] = useState(true)

  // 재생 위치: 다음에 적용할 장면 번호와, 사이클 시작부터 지난 시간
  const cursor = useRef({ index: 0, elapsed: 0 })

  const animated = !reduced && devScene === null
  const running = animated && ready && userPlaying && onScreen && tabVisible

  useEffect(() => {
    const el = ref.current
    if (!el || !animated) return
    const observer = new IntersectionObserver((entries) => setOnScreen(entries.some((e) => e.isIntersecting)), {
      threshold: 0.2,
    })
    observer.observe(el)
    const onVisibility = () => setTabVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [animated])

  useEffect(() => {
    if (!running || script.length === 0) return
    let timer = 0
    let startedAt = performance.now()

    const schedule = () => {
      const c = cursor.current
      const cycleEnd = script[script.length - 1].at + restMs
      const target = c.index < script.length ? script[c.index].at : cycleEnd
      timer = window.setTimeout(
        () => {
          if (c.index < script.length) {
            const scene = script[c.index]
            c.index += 1
            c.elapsed = scene.at
            setState((prev) => applyScene(prev, scene))
          } else {
            // 한 사이클 끝: 처음 상태로 돌아가 다시 시작
            c.index = 0
            c.elapsed = 0
            setState(initial)
          }
          startedAt = performance.now()
          schedule()
        },
        Math.max(0, target - c.elapsed),
      )
    }
    schedule()

    return () => {
      window.clearTimeout(timer)
      // 일시정지: 마지막 장면 이후 흐른 시간을 기억해 이어서 재생
      cursor.current.elapsed += performance.now() - startedAt
    }
  }, [running, script, restMs, initial])

  const play = useCallback(() => setUserPlaying(true), [])
  const pause = useCallback(() => setUserPlaying(false), [])
  const restart = useCallback(() => {
    cursor.current = { index: 0, elapsed: 0 }
    setState(initial)
    setUserPlaying(true)
  }, [initial])

  const stillState = useMemo(() => stateAtScene(initial, script, stillIndex), [initial, script, stillIndex])
  const devState = useMemo(
    () => (devScene === null ? null : stateAtScene(initial, script, devScene)),
    [devScene, initial, script],
  )

  return {
    ref,
    state: reduced ? stillState : (devState ?? state),
    playing: userPlaying,
    animated,
    devScene,
    play,
    pause,
    restart,
  }
}

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function readReducedMotion() {
  return window.matchMedia(REDUCED_MOTION).matches
}

function noopSubscribe() {
  return () => {}
}

/** 개발 모드 전용: ?previewScene=번호 (프로덕션 빌드에서는 늘 null) */
function readDevScene(): number | null {
  if (process.env.NODE_ENV === 'production') return null
  const raw = new URLSearchParams(window.location.search).get('previewScene')
  if (raw === null || raw.trim() === '') return null
  const value = Number(raw)
  return Number.isInteger(value) && value >= 0 ? value : null
}
