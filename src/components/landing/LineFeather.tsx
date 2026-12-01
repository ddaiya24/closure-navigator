import { useId, type CSSProperties } from 'react'

/**
 * 선으로 그린 깃털 일러스트 (2026-12-01, 홈 맨 아래 깃털 배경용). 채색 없이 선(stroke)만, 색은 currentColor.
 * viewBox 60 × 200 (가로:세로 ≈ 1:3.3). 선 굵기는 크기와 상관없이 화면 픽셀 그대로 (vector-effect: non-scaling-stroke):
 *   깃대 1.4px → 윤곽 1.1px → 깃가지·솜털 0.6px (앱 아이콘 lucide 선 약 1.5px보다 가늘게, 아이콘보다 튀지 않게)
 * 모양: 위아래로 길쭉한 타원, 끝은 둥글고 아래로 갈수록 좁아짐 / 가운데보다 오른쪽으로 조금 치우친 깃대가 깃 밖으로 빠져나와 가늘게 끝남 /
 *   깃대 양옆으로 사선 깃가지 / 가장자리에 갈라진 틈 3곳 / 깃 밑부분에 짧은 솜털
 */

/** 깃대: 위 끝 → 깃 아래(169) → 깃 밖 끝(198). 가운데(30)보다 오른쪽으로 치우치고 아래로 갈수록 살짝 왼쪽으로 휜다 */
function rachisX(y: number) {
  return 33 - (y / 200) ** 2 * 2.5
}

const r = (n: number) => Math.round(n * 10) / 10

/** 깃 윤곽: 오른쪽 위 → 틈 1 → 오른쪽 아래 → 깃대 자리 → 왼쪽 아래 → 틈 2 → 왼쪽 위 → 틈 3 → 위 끝 */
const VANE_PATH = [
  'M33 4',
  'C46 6 54 30 54 62',
  'L54 69',
  // 틈 1 (오른쪽): 깃가지 방향(바깥 위 → 안쪽 아래)으로 좁고 얕은 V자
  'L49.5 74.5 L53.8 75.5',
  'C53 104 50 132 44 150',
  'C40.5 159 36.5 165 32.5 169',
  'C28.5 165 23.5 159 19.5 152',
  // 틈 2 (왼쪽 아래)
  'L22.5 147.5 L17.8 147',
  'C12 128 8 100 8 76',
  // 틈 3 (왼쪽 위)
  'L12.6 70.8 L8.3 68',
  'C9.5 32 20 6 33 4',
  'Z',
].join(' ')

/** 깃가지: 깃대에서 바깥 위로 비스듬히 뻗는 선 (윤곽으로 잘라 쓰므로 넉넉하게) */
const BARBS = (() => {
  const lines: string[] = []
  for (let y = 14; y <= 168; y += 4.4) {
    const x = rachisX(y)
    const rise = 22 - (y / 170) * 8 // 사선으로, 위쪽 깃가지일수록 더 가파르게
    for (const side of [1, -1]) {
      const endX = x + side * 30
      lines.push(`M${r(x)} ${r(y)} Q${r(x + side * 13)} ${r(y - rise * 0.25)} ${r(endX)} ${r(y - rise)}`)
    }
  }
  return lines.join(' ')
})()

/** 깃대 선 (위 끝에서 깃 밖 끝까지) */
const RACHIS_PATH = (() => {
  const points: string[] = []
  for (let y = 6; y <= 198; y += 8) points.push(`${r(rachisX(y))} ${y}`)
  return `M${points.join(' L')}`
})()

/** 솜털: 깃대가 빠져나오는 곳 근처에서 양옆으로 흩어지는 짧고 부드러운 곡선 */
const DOWN = [
  [167, -1, 8, 2],
  [168, 1, 9, 1],
  [170, -1, 9, 5],
  [171.5, 1, 8, 5],
  [173.5, -1, 7, 7],
  [175, 1, 7, 7],
  [177.5, -1, 5, 6],
  [179, 1, 5, 6],
  [182, -1, 3.5, 4],
  [183, 1, 3.5, 4],
]
  .map(([y, side, len, drop]) => {
    const x = rachisX(y)
    const endX = x + side * len
    return `M${r(x)} ${y} C${r(x + side * len * 0.4)} ${r(y - 2)} ${r(x + side * len * 0.75)} ${r(y + drop * 0.4)} ${r(endX)} ${r(y + drop)}`
  })
  .join(' ')

export function LineFeather({ className, style }: { className?: string; style?: CSSProperties }) {
  const clipId = `line-feather-${useId().replace(/:/g, '')}`
  return (
    <svg
      viewBox="0 0 60 200"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={style}
    >
      <defs>
        <clipPath id={clipId}>
          <path d={VANE_PATH} />
        </clipPath>
      </defs>
      <path d={BARBS} clipPath={`url(#${clipId})`} strokeWidth={0.6} strokeOpacity={0.7} vectorEffect="non-scaling-stroke" />
      <path d={VANE_PATH} strokeWidth={1.1} vectorEffect="non-scaling-stroke" />
      <path d={DOWN} strokeWidth={0.6} strokeOpacity={0.75} vectorEffect="non-scaling-stroke" />
      <path d={RACHIS_PATH} strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
