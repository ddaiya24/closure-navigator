'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { entranceDelay, entranceMode, scheduleRowDelay, type EntranceKey, type EntranceMode } from '@/lib/dashboard'
import s from '../entrance.module.css'

/** 이 탭(세션)에서 대시보드 등장 효과를 이미 봤는지 */
const ENTERED_KEY = 'closure-navigator:dashboard-entered:v1'

function readEntered(): boolean {
  try {
    return window.sessionStorage.getItem(ENTERED_KEY) === '1'
  } catch {
    // 저장소를 쓸 수 없으면 처음 들어온 것으로 본다
    return false
  }
}

function markEntered() {
  try {
    window.sessionStorage.setItem(ENTERED_KEY, '1')
  } catch {
    // 기록하지 못해도 동작에는 문제없다 (다음에 다시 전체 효과)
  }
}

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
 * 세션에서 처음이면 순서대로 떠오르고, 같은 세션에서 다시 들어오면 0.2초 페이드인만 한다 (sessionStorage).
 * 모드는 처음 그릴 때 정해 두고 바꾸지 않는다 (다시 그려져도 효과가 바뀌지 않게).
 */
export function useEntrance(): Entrance {
  // 이 훅을 쓰는 화면은 데이터 준비 뒤에만(브라우저에서만) 그려지므로 처음 상태에서 저장소를 읽어도 된다
  const [mode] = useState<EntranceMode>(() => entranceMode(readEntered()))

  useEffect(() => {
    markEntered()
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
