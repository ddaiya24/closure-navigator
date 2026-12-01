'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { entranceDelay, entranceMode, scheduleRowDelay, type EntranceKey, type EntranceMode } from '@/lib/dashboard'
import s from '../entrance.module.css'

/**
 * 이번 페이지 불러오기에서 대시보드 등장 효과를 이미 보여 줬는지 (모듈 변수, 2026-12-01).
 * 새로고침·새 탭은 자바스크립트를 처음부터 다시 불러오므로 false로 돌아가 전체 효과가 다시 나온다.
 * 앱 안에서 다른 페이지에 갔다가 돌아오면(클라이언트 이동) true로 남아 짧은 페이드인만 한다.
 */
let enteredThisPageLoad = false

/** 카드·인사 문구에 붙일 클래스와 시작 지연 */
export interface EntranceStyle {
  className: string
  style?: CSSProperties
}

export interface Entrance {
  mode: EntranceMode
  /** 카드·인사 문구에 붙일 클래스와 시작 지연 */
  item: (key: EntranceKey) => EntranceStyle
  /** 그 요소가 나타나기 시작하는 시점(ms). 카드 안 숫자 카운트업도 이때 시작한다 (quick이면 0) */
  delay: (key: EntranceKey) => number
  /** 다가오는 일정 표 행 (quick이면 효과 없음: 카드의 페이드인과 함께 나타남) */
  row: (rowIndex: number) => EntranceStyle
}

/**
 * 대시보드 등장 효과 (2026-12-01). 실제 카드가 처음 그려질 때(= isReady가 true가 된 뒤, 브라우저에서만) 부른다.
 * 페이지를 새로 불러왔을 때(첫 방문·새로고침)는 순서대로 떠오르고, 앱 안에서 다른 페이지에 갔다 돌아오면 0.2초 페이드인만 한다.
 * 모드는 처음 그릴 때 정해 두고 바꾸지 않는다 (다시 그려져도 효과가 바뀌지 않게).
 */
export function useEntrance(): Entrance {
  const [mode] = useState<EntranceMode>(() => entranceMode(enteredThisPageLoad))

  useEffect(() => {
    enteredThisPageLoad = true
  }, [])

  return {
    mode,
    item: (key) => ({
      className: mode === 'full' ? s.rise : s.fade,
      style: { '--enter-delay': `${entranceDelay(key, mode)}ms` } as CSSProperties,
    }),
    delay: (key) => entranceDelay(key, mode),
    row: (rowIndex) => {
      const delay = scheduleRowDelay(rowIndex, mode)
      return delay === null ? { className: '' } : { className: s.row, style: { '--enter-delay': `${delay}ms` } as CSSProperties }
    },
  }
}
