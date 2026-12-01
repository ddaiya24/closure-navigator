/** 깃털 SVG 세 종류가 함께 쓰는 작은 계산 (2026-12-01) */

/** 소수 첫째 자리까지 (SVG 경로 문자열을 짧게) */
export const r = (n: number) => Math.round(n * 10) / 10

/**
 * 0~1 사이의, 항상 같은 값이 나오는 흔들림.
 * 정수 해시라 서버(Node)와 어느 브라우저에서나 같은 그림이 나온다 (hydration 경고 없음)
 */
export function jitter(i: number) {
  let h = Math.imul(i + 1, 2654435761) >>> 0
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0
  return (h % 1000) / 1000
}

/** 깃대가 지나는 점 [y, x] 목록에서 높이 y의 x를 직선 보간으로 구한다 (y는 위→아래 또는 아래→위 한 방향) */
export function xAt(points: readonly (readonly [number, number])[], y: number) {
  const asc = points[0][0] < points[points.length - 1][0]
  const pts = asc ? points : [...points].reverse()
  if (y <= pts[0][0]) return pts[0][1]
  for (let i = 1; i < pts.length; i++) {
    const [y1, x1] = pts[i]
    const [y0, x0] = pts[i - 1]
    if (y <= y1) return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0)
  }
  return pts[pts.length - 1][1]
}

/** 윤곽 점 [x, y]. 세 번째 값이 true면 뾰족한 점(갈라진 끝·틈 안쪽)이라 양옆을 곧은 선으로 잇는다 */
export type OutlinePoint = readonly [number, number] | readonly [number, number, true]

/** 점들을 지나는 부드러운 닫힌 윤곽 (Catmull-Rom → 베지어). 뾰족한 점 양옆은 직선 */
export function outlinePath(points: readonly OutlinePoint[]) {
  const n = points.length
  const at = (i: number) => points[(i + n) % n]
  let d = `M${r(points[0][0])} ${r(points[0][1])}`
  for (let i = 0; i < n; i++) {
    const p0 = at(i - 1)
    const p1 = at(i)
    const p2 = at(i + 1)
    const p3 = at(i + 2)
    if (p1[2] || p2[2]) {
      d += ` L${r(p2[0])} ${r(p2[1])}`
      continue
    }
    const c1x = p1[0] + (p2[0] - p0[0]) / 6
    const c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6
    const c2y = p2[1] - (p3[1] - p1[1]) / 6
    d += ` C${r(c1x)} ${r(c1y)} ${r(c2x)} ${r(c2y)} ${r(p2[0])} ${r(p2[1])}`
  }
  return `${d} Z`
}
