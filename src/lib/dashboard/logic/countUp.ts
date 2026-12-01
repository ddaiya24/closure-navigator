/**
 * 숫자 카운트업 계산 (순수 함수, 2026-12-01). 화면 쪽은 components/dashboard/hooks/useCountUp.ts.
 */

/** 카운트업 시간 (ms) */
export const COUNT_UP_MS = 800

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

/**
 * 움직일지: 값이 0이면 효과 없이 0, 이미 같은 값이면 그대로, 움직임 줄이기 설정이면 바로 최종 값.
 */
export function shouldCountUp(from: number, to: number, reducedMotion: boolean): boolean {
  return !reducedMotion && to !== 0 && from !== to
}

/**
 * 지원금 합계를 어떤 단위로 셀지: 만 원으로 나누어떨어지면 만 원 단위(중간에 '3,512,345원'처럼 단위가 바뀌지 않게).
 * 세는 값(count)과 보여 줄 글자를 만드는 함수(format)를 돌려준다.
 */
export function supportTotalCounter(total: number, isMaxBased: boolean): { count: number; format: (n: number) => string } {
  const prefix = isMaxBased ? '최대' : '약'
  if (total % 10_000 === 0) {
    return { count: total / 10_000, format: (n) => `${prefix} ${n.toLocaleString('ko-KR')}만 원` }
  }
  return { count: total, format: (n) => `${prefix} ${n.toLocaleString('ko-KR')}원` }
}
