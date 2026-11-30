/**
 * 정산 잔액 흐름 작은 그래프 (SVG 경로 문자열만 만든다, 축·눈금 없음).
 * 값은 날짜 순 잔액. 위아래 여백을 두고 높이에 맞춰 늘린다.
 */

export interface Sparkline {
  /** 선 */
  line: string
  /** 선 아래를 채우는 면 */
  area: string
  /** 마지막 점 위치 */
  last: { x: number; y: number }
}

const round = (n: number) => Math.round(n * 10) / 10

/** 점이 2개 미만이면 그릴 것이 없어 null */
export function buildSparkline(values: readonly number[], width: number, height: number, padding = 8): Sparkline | null {
  if (values.length < 2) return null
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const points = values.map((value, i) => ({
    x: round((i / (values.length - 1)) * width),
    // 값이 모두 같으면 가운데 수평선
    y: round(max === min ? height / 2 : padding + (1 - (value - min) / span) * (height - padding * 2)),
  }))
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ')
  return { line, area: `${line} L${width},${height} L0,${height} Z`, last: points[points.length - 1] }
}
