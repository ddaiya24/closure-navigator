import { useId, type CSSProperties } from 'react'
import { jitter, outlinePath, r } from './featherMath'

/**
 * 흰 깃털 일러스트 ② 넓은 깃털 (2026-12-01, 홈 맨 아래 깃털 배경용). 검은 바탕에 붓으로 칠한 흰 깃털 그림을 본뜸, 색은 currentColor.
 * viewBox 158 × 112 (사진처럼 왼쪽 위 → 오른쪽 아래로 비스듬히 누운 모양).
 * 모양: 넓고 살짝 휜 깃, 끝은 둥글고 뭉툭 / 위쪽 가장자리에 깊게 파인 틈 하나와 작은 틈 하나 /
 *   아래쪽 가장자리는 여러 갈래로 찢어져 아래로 삐죽삐죽 / 깃대는 회색 가는 선 / 밑동에 짧은 솜털과 가는 깃촉
 */

/** 깃 윤곽 (밑동 → 위쪽 가장자리 → 둥근 끝 → 찢어진 아래쪽 가장자리). true는 뾰족한 점 */
const VANE_PATH = outlinePath([
  [15, 23],
  [28, 28.5],
  [44, 32],
  [54, 33.5, true], // 위쪽 큰 틈: 바깥 끝
  [41, 44, true], //   안쪽 끝
  [49, 38.5],
  [63, 45],
  [72, 50.5, true], // 위쪽 작은 틈
  [70, 54.5, true],
  [79, 53],
  [92, 54],
  [106, 55.5],
  [124, 61],
  [140, 65.5],
  [150, 70],
  [155, 78],
  [153, 86],
  [145, 93.5],
  [134, 98],
  [123, 102.5],
  [117, 110, true], // 아래쪽 갈래들
  [111, 104, true],
  [101, 105.5],
  [93, 106.5, true],
  [88, 100.5, true],
  [83, 108.5, true],
  [77, 101, true],
  [68, 98],
  [61, 95, true],
  [57, 105, true],
  [52, 94.5, true],
  [45, 90],
  [40, 85.5, true],
  [35, 89, true],
  [35, 76],
  [27, 65],
  [19, 51],
  [12, 38],
  [8.5, 28],
])

/** 깃대: 밑동에서 끝까지 위로 볼록하게 휜 선 */
const RACHIS_PATH = 'M15 24 C24 44 40 66 60 75 C82 84 112 85 150 77'
/** 깃 밖으로 나온 깃촉 */
const QUILL_PATH = 'M15 24 C11 17 6 9 2 2'
/** 깃대 위의 점 (t: 0 밑동 → 1 끝). RACHIS_PATH 두 구간을 같은 식으로 계산 */
function rachisAt(t: number): [number, number] {
  const seg = t < 0.5 ? [[15, 24], [24, 44], [40, 66], [60, 75]] : [[60, 75], [82, 84], [112, 85], [150, 77]]
  const u = t < 0.5 ? t * 2 : (t - 0.5) * 2
  const v = 1 - u
  const x = v ** 3 * seg[0][0] + 3 * v * v * u * seg[1][0] + 3 * v * u * u * seg[2][0] + u ** 3 * seg[3][0]
  const y = v ** 3 * seg[0][1] + 3 * v * v * u * seg[1][1] + 3 * v * u * u * seg[2][1] + u ** 3 * seg[3][1]
  return [x, y]
}

/** 아래쪽 가장자리의 찢어진 잔털: 깃대 아래에서 가장자리 밖으로 조금 삐져나오는 가는 붓 자국 */
const STRANDS = (() => {
  const lines: string[] = []
  for (let i = 0; i < 46; i++) {
    const t = 0.12 + (i / 45) * 0.8
    const [x, y] = rachisAt(t)
    const len = 20 + jitter(i) * 11 - t * 5
    const ex = x - len * (0.28 + jitter(i + 60) * 0.12)
    const ey = y + len
    lines.push(`M${r(x)} ${r(y + 4)} Q${r(x - len * 0.1)} ${r(y + len * 0.6)} ${r(ex)} ${r(ey)}`)
  }
  return lines.join(' ')
})()

/** 밑동 솜털: 깃촉 둘레로 짧게 흩어지는 부드러운 털 */
const FLUFF_PATH = (() => {
  const lines: string[] = []
  for (let i = 0; i < 16; i++) {
    const a = -Math.PI * 0.95 + (i / 15) * Math.PI * 1.15 + (jitter(i + 30) - 0.5) * 0.3
    const len = 6 + jitter(i + 10) * 7
    const sx = 13 + (jitter(i + 20) - 0.5) * 3
    const sy = 22 + (jitter(i + 40) - 0.5) * 3
    const ex = sx + Math.cos(a) * len
    const ey = sy + Math.sin(a) * len
    const bend = (jitter(i + 50) - 0.5) * 4
    lines.push(`M${r(sx)} ${r(sy)} Q${r((sx + ex) / 2 + bend)} ${r((sy + ey) / 2 - bend)} ${r(ex)} ${r(ey)}`)
  }
  return lines.join(' ')
})()

export function PaintedFeather({ className, style }: { className?: string; style?: CSSProperties }) {
  const id = `painted-${useId().replace(/:/g, '')}`
  return (
    <svg
      viewBox="0 0 158 112"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={style}
    >
      <defs>
        <clipPath id={`${id}-clip`}>
          <path d={VANE_PATH} />
        </clipPath>
      </defs>
      {/* 잔털은 깃 뒤에 깔아 가장자리 밖으로 나온 끝만 보이게 */}
      <path d={STRANDS} stroke="currentColor" strokeOpacity={0.5} strokeWidth={0.6} />
      {/* 깃: 거의 불투명한 흰색 */}
      <path d={VANE_PATH} fill="currentColor" />
      {/* 깃대 아래쪽의 옅은 회색 그늘 (붓으로 칠한 명암) */}
      <path d={RACHIS_PATH} clipPath={`url(#${id}-clip)`} stroke="#000" strokeOpacity={0.035} strokeWidth={8} />
      <path d={RACHIS_PATH} clipPath={`url(#${id}-clip)`} stroke="#000" strokeOpacity={0.22} strokeWidth={0.7} />
      {/* 밑동 */}
      <path d={FLUFF_PATH} stroke="currentColor" strokeOpacity={0.7} strokeWidth={0.45} />
      <path d={QUILL_PATH} stroke="currentColor" strokeWidth={1.1} />
    </svg>
  )
}
