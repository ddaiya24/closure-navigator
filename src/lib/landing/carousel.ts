/**
 * 랜딩 '사장님을 위한, 맞춤 도우미' 3D 원형 캐러셀 계산 (순수 함수, 2026-12-01).
 * 고리의 회전각 theta(도, 끝없이 커지거나 작아질 수 있음)가 상태의 전부이고, 나머지는 모두 여기서 계산한다.
 * 카드 i의 고리 위 위치각 = i × 간격 + theta. 위치각이 0인 카드가 정면.
 */

/** -180 < a ≤ 180 으로 */
export function normalizeAngle(angle: number): number {
  const a = ((angle % 360) + 360) % 360
  return a > 180 ? a - 360 : a
}

/** 카드 i의 위치각 (정면 = 0, 오른쪽 +, 뒤 = ±180) */
export function cardAngle(index: number, theta: number, step: number): number {
  return normalizeAngle(index * step + theta)
}

/** 정면 카드 번호 (0부터) */
export function frontIndex(theta: number, count: number, step: number): number {
  const i = Math.round(-theta / step)
  return ((i % count) + count) % count
}

/** 정면에서 멀어질수록 흐리게: 정면 1 → 뒤 0.35 */
export const MIN_OPACITY = 0.35

export function cardOpacity(angle: number): number {
  return 1 - (1 - MIN_OPACITY) * (Math.abs(normalizeAngle(angle)) / 180)
}

/**
 * 카드가 정면 쪽으로 돌아보는 정도 (0~1). 0이면 고리 바깥을 그대로 향해 90도 옆 카드가 화면과 수직이 되어 보이지 않는다.
 * 위치각의 이만큼을 되돌려 옆 카드가 비스듬히 살짝 보이게 한다.
 */
export const FACE_FORWARD = 0.5

/** 카드가 실제로 향하는 각도 = 위치각 × (1 − FACE_FORWARD) 가 되도록 되돌리는 각 */
export function counterRotation(angle: number, faceForward: number = FACE_FORWARD): number {
  return -normalizeAngle(angle) * faceForward
}

/** 카드 i가 정면에 오는 theta 중 지금 theta에서 가장 가까운 값 (점을 눌렀을 때 짧은 쪽으로 돌게) */
export function thetaForIndex(index: number, theta: number, step: number): number {
  const base = -index * step
  return base + Math.round((theta - base) / 360) * 360
}

/** 빠르게 넘긴 것으로 보는 속도 (도/ms). 카드 폭의 80%를 끌면 90도이므로 대략 초당 550~670px (가볍게 휙 넘기는 정도) */
export const FLICK_SPEED = 0.25

/**
 * 손을 뗐을 때 멈출 theta: 가장 가까운 카드 자리. 빠르게 휙 넘겼으면(속도 ≥ FLICK_SPEED) 그 방향으로 한 칸 더.
 * @param velocity 손을 떼기 직전 회전 속도 (도/ms, 오른쪽으로 끌면 +)
 */
export function snapTheta(theta: number, velocity: number, step: number): number {
  const nearest = Math.round(theta / step) * step
  if (Math.abs(velocity) < FLICK_SPEED) return nearest
  const dir = Math.sign(velocity)
  // 이미 그 방향으로 반 칸 넘게 넘어가 가장 가까운 자리가 그쪽이면 그대로, 아니면 한 칸 더
  return (nearest - theta) * dir > 0 ? nearest : nearest + dir * step
}

/** 끝으로 갈수록 느려지는 곡선 (ease-out cubic), t는 0~1 */
export function easeOut(t: number): number {
  const c = Math.min(1, Math.max(0, t))
  return 1 - (1 - c) ** 3
}
