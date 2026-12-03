/**
 * 앱 공통 움직임 값 (2026-12-03). 대시보드에서 쓰던 값을 기준으로 정리했다.
 * CSS 쪽 같은 값은 src/app/motion.css의 --motion-* 변수 — 바꾸면 둘 다 바꾼다.
 * 목표는 '정돈된 느낌': transform·opacity 위주, 페이지에 들어와 모든 등장이 1초 안에 끝나게.
 */
export const MOTION = {
  /** 요소 등장 시간 */
  enterMs: 450,
  /** 등장할 때 아래에서 떠오르는 거리 */
  distancePx: 16,
  /** 부드럽게 감속하는 곡선 */
  ease: 'cubic-bezier(0.22, 1, 0.36, 1)',
  /** 버튼 누름·hover 같은 빠른 반응 */
  quickMs: 150,
  /** 순차 등장 간격 */
  staggerMs: 60,
  /** 순차 간격을 주는 최대 개수 (그 뒤는 바로 등장) */
  staggerMax: 6,
  /** 페이지 전환 */
  pageMs: 350,
  pageDistancePx: 12,
  /** 탭 선택 표시 이동 */
  indicatorMs: 250,
  /** 모달 열기·닫기 */
  dialogInMs: 300,
  dialogOutMs: 200,
  /** 숫자 카운트업 */
  countUpMs: 800,
  /** 스크립트가 끝내 안 돌아도 이 시간 뒤엔 무조건 보인다 (CSS 안전장치) */
  failsafeMs: 2000,
} as const

/** 순차 등장 지연 (ms): 처음 staggerMax개만 간격을 주고 나머지는 0 */
export function staggerDelay(index: number, baseMs = 0): number {
  return index < MOTION.staggerMax ? baseMs + index * MOTION.staggerMs : baseMs
}

/** 카운트업 시간 (ms) */
export const COUNT_UP_MS = MOTION.countUpMs

/** 끝으로 갈수록 느려지는 곡선 (ease-out cubic). t는 0~1 */
export function easeOutCubic(t: number): number {
  const clamped = Math.min(1, Math.max(0, t))
  return 1 - (1 - clamped) ** 3
}

/**
 * 시작한 지 elapsedMs 지났을 때 보여 줄 값. 시작 전(음수, 등장 지연 중)은 from, 끝나면 정확히 to.
 * 중간값은 소수일 수 있다 (막대는 그대로, 숫자는 화면에서 반올림).
 */
export function countUpValue(from: number, to: number, elapsedMs: number, durationMs: number = COUNT_UP_MS): number {
  if (elapsedMs <= 0) return from
  if (elapsedMs >= durationMs) return to
  return from + (to - from) * easeOutCubic(elapsedMs / durationMs)
}

/** 움직일지: 값이 0이면 효과 없이 0, 이미 같은 값이면 그대로, 움직임 줄이기 설정이면 바로 최종 값 */
export function shouldCountUp(from: number, to: number, reducedMotion: boolean): boolean {
  return !reducedMotion && to !== 0 && from !== to
}

/** 브라우저의 '동작 줄이기' 설정 (서버에서는 false) */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
}
