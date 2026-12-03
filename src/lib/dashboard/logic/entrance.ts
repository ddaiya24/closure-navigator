/**
 * 대시보드 등장 효과의 순서와 시간 (순수 함수, 2026-12-01).
 * 데이터가 준비돼(isReady) 실제 카드가 처음 그려질 때 시작한다.
 * 2026-12-03: 앱 공통 값(src/lib/shared/motion.ts)에 맞춤 — 간격 70→60ms, 이동 20→16px(CSS),
 * 일정 표 행은 카드가 떠오르기 시작하고 0.2초 뒤부터 (모든 등장이 1초 안에 끝나게)
 */
import { MOTION } from '@/lib/shared/motion'


/** 등장 순서. 오른쪽 위 버튼들은 인사 문구(greeting)와 함께 나타난다 */
export const ENTRANCE_ORDER = ['greeting', 'roadmap', 'settlement', 'support', 'schedule', 'disposal', 'community'] as const

export type EntranceKey = (typeof ENTRANCE_ORDER)[number]

export const ENTRANCE_TIMING = {
  /** 요소 사이 간격 */
  stepMs: MOTION.staggerMs,
  /** 요소 하나가 떠오르는 시간 */
  durationMs: MOTION.enterMs,
  /** 일정 카드가 떠오르기 시작하고 첫 행이 나타날 때까지 */
  rowStartMs: 200,
  /** 일정 표 행 사이 간격 */
  rowStepMs: 40,
  /** 다시 들어왔을 때의 짧은 페이드인 */
  quickMs: 200,
} as const

/**
 * - full: 페이지를 새로 불러옴(첫 방문·새로고침) → 순서대로 떠오르기 + 일정 표 행 차례로
 * - quick: 앱 안에서 다른 페이지에 갔다 다시 들어옴 → 간격 없이 한꺼번에 짧게 페이드인
 * 움직임 줄이기 설정이면 CSS에서 모두 끈다 (여기서는 다루지 않는다)
 */
export type EntranceMode = 'full' | 'quick'

export function entranceMode(enteredBeforeInThisPageLoad: boolean): EntranceMode {
  return enteredBeforeInThisPageLoad ? 'quick' : 'full'
}

/** 요소의 시작 지연(ms). quick이면 모두 0 */
export function entranceDelay(key: EntranceKey, mode: EntranceMode): number {
  return mode === 'full' ? ENTRANCE_ORDER.indexOf(key) * ENTRANCE_TIMING.stepMs : 0
}

/** 다가오는 일정 표 행의 시작 지연(ms): 일정 카드가 떠오르는 도중(0.2초 뒤)부터 위에서 하나씩. quick이면 행 효과 없음(null) */
export function scheduleRowDelay(rowIndex: number, mode: EntranceMode): number | null {
  if (mode === 'quick') return null
  return entranceDelay('schedule', mode) + ENTRANCE_TIMING.rowStartMs + rowIndex * ENTRANCE_TIMING.rowStepMs
}
