'use client'

import { useLayoutEffect, useRef, type DependencyList } from 'react'

/**
 * 탭·메뉴의 선택 표시가 새 자리로 0.25초 동안 미끄러지게 한다 (2026-12-03).
 *   const ref = useSlidingIndicator<HTMLDivElement>([activeKey])
 *   <div ref={ref} className="relative">  ← position: relative 필요
 *     <span className="motion-indicator 모양클래스" aria-hidden="true" />
 *     <button data-indicator-active={active ? 'true' : undefined}>…</button>
 *   </div>
 * - 선택된 요소([data-indicator-active="true"])의 위치·크기를 재서 부모에 --indicator-x/y/w/h를 넣는다
 * - 처음 자리를 잡을 때는 움직이지 않고(data-indicator="ready"), 그 뒤 선택이 바뀔 때만 미끄러진다(data-indicator-moving)
 * - 준비된 뒤에만 원래 선택 배경을 숨기도록 화면 CSS에서 [data-indicator='ready']를 기준으로 쓴다 → 스크립트가 안 돌면 원래 모양 그대로
 * - 크기가 바뀌면(창 크기·글꼴) 다시 잰다
 */
export function useSlidingIndicator<T extends HTMLElement>(deps: DependencyList) {
  const ref = useRef<T>(null)

  useLayoutEffect(() => {
    const container = ref.current
    if (!container) return
    const measure = () => {
      const active = container.querySelector<HTMLElement>('[data-indicator-active="true"]')
      if (!active) {
        container.removeAttribute('data-indicator')
        return
      }
      const box = container.getBoundingClientRect()
      const target = active.getBoundingClientRect()
      container.style.setProperty('--indicator-x', `${target.left - box.left + container.scrollLeft - container.clientLeft}px`)
      container.style.setProperty('--indicator-y', `${target.top - box.top + container.scrollTop - container.clientTop}px`)
      container.style.setProperty('--indicator-w', `${target.width}px`)
      container.style.setProperty('--indicator-h', `${target.height}px`)
      if (container.dataset.indicator === 'ready') {
        container.dataset.indicatorMoving = 'true'
      } else {
        container.dataset.indicator = 'ready'
      }
    }
    measure()
    let size = `${container.clientWidth}x${container.clientHeight}`
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
      // 실제로 크기가 바뀌었을 때만(창 크기·글꼴), 미끄러지지 않고 바로 맞춘다 (처음 관찰 시작 때의 호출은 건너뜀)
      const next = `${container.clientWidth}x${container.clientHeight}`
      if (next === size) return
      size = next
      delete container.dataset.indicatorMoving
      measure()
      delete container.dataset.indicatorMoving
    })
    observer?.observe(container)
    return () => observer?.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  return ref
}
