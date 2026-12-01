import { useId, type CSSProperties } from 'react'
import { jitter, r, xAt } from './featherMath'

/**
 * 흰 깃털 일러스트 ① 곧은 깃털 (2026-12-01, 홈 맨 아래 깃털 배경용). 검은 바탕의 곧은 흰 깃털 사진을 본뜬 채색 그림, 색은 currentColor.
 * 함께 쓰는 깃털: ② PaintedFeather(붓으로 칠한 넓은 깃털)
 * viewBox 70 × 262 (가로:세로 ≈ 1:3.7, 그림이라 크기에 따라 선도 같이 커진다).
 * 모양: 위가 둥글고 아래로 갈수록 좁아지는 길쭉한 깃 / 오른쪽으로 휘는 흰 깃대가 깃 밖으로 빠져나와 반투명한 깃촉으로 가늘게 끝남 /
 *   깃대에서 비스듬히 위로 뻗는 잔결 / 왼쪽 가장자리 갈라진 틈 3곳, 오른쪽 1곳 / 깃 밑동의 가는 솜털
 * 색: 깃대 쪽이 가장 밝고 가장자리·밑동으로 갈수록 살짝 투명해진다 (사진처럼 은은한 흰색)
 */

/** 깃대가 지나는 점 (y, x). 그 사이는 직선으로 이어 계산한다 */
const RACHIS_POINTS: readonly [number, number][] = [
  [6, 23.5],
  [40, 32],
  [70, 38.8],
  [100, 43],
  [130, 45.6],
  [170, 45.8],
  [207, 41],
]

const rachisX = (y: number) => xAt(RACHIS_POINTS, y)

/** 깃 윤곽: 위 끝 → 오른쪽(틈 1곳) → 깃대 밑동 → 왼쪽 아래 → 왼쪽(틈 3곳) → 위 끝 */
const VANE_PATH = [
  'M17 3',
  'C25 2 31 4.5 34.5 8.5',
  'C44 18 52 36 56.5 60',
  'C61.5 86 65.5 110 65.5 136',
  'C65.5 142 65.2 146 64.7 150',
  'L57.8 157.4 L64.4 151.8', // 오른쪽 틈 (깃가지 방향으로 가늘고 깊게)
  'C64 166 61 177 56.5 186',
  'C52 194 46.5 200 40.5 205',
  'L37.5 205.5',
  'C30 203 24 197 19.5 189',
  'C16 183.5 13.5 176 12.2 168',
  'L20.5 172.6 L12 166.2', // 왼쪽 아래 틈 (사진에서 가장 크게 갈라진 곳)
  'C10 154 8.6 140 8 128',
  'L14.6 132 L7.9 126.4', // 왼쪽 가운데 틈
  'C6.8 115 5.8 104 5.2 96',
  'L11 99.4 L5 94.4', // 왼쪽 위 틈
  'C3.4 76 1.8 60 1.8 46',
  'C1.8 30 5 13 17 3',
  'Z',
].join(' ')

/** 잔결: 깃대에서 바깥 위로 비스듬히 뻗는 아주 가는 선 (윤곽으로 잘라 쓴다) */
const BARBS = (() => {
  const lines: string[] = []
  for (let y = 10; y <= 206; y += 1.8) {
    const x = rachisX(y)
    lines.push(`M${r(x)} ${r(y)} Q${r(x - 14)} ${r(y - 6)} ${r(x - 48)} ${r(y - 30)}`)
    lines.push(`M${r(x)} ${r(y)} Q${r(x + 10)} ${r(y - 5)} ${r(x + 32)} ${r(y - 22)}`)
  }
  return lines.join(' ')
})()

/** 깃대 (깃 안쪽) */
const RACHIS_PATH = 'M23.5 6 C33 35 43 80 45.5 125 C47 160 45 190 41 207'
/** 깃촉: 깃 밖으로 빠져나와 왼쪽 아래로 가늘게 */
const QUILL_PATH = 'M41 205 C38.5 225 29 243 18.5 258'

/** 결 사이 밝은 줄: 사진처럼 군데군데 결이 겹쳐 더 하얗게 보이는 곳 */
const STREAKS = [24, 47, 63, 88, 104, 121, 139, 158, 176, 193]
  .map((y, i) => {
    const x = rachisX(y)
    const side = i % 2 === 0 ? -1 : 1
    const len = side < 0 ? 44 : 30
    return `M${r(x)} ${y} Q${r(x + side * len * 0.3)} ${r(y - 6)} ${r(x + side * len)} ${r(y - len * 0.68)}`
  })
  .join(' ')

/** 솜털 한 가닥: 밑동에서 바깥 아래로 구불구불 흩어지는 아주 가는 털 */
function wisp(i: number, x: number, y: number, side: 1 | -1, len: number, drop: number) {
  const wave = (jitter(i + 200) - 0.5) * 5
  const mx = x + side * len * 0.5
  const my = y + drop * 0.35 + wave
  const ex = x + side * len
  const ey = y + drop
  return `M${r(x)} ${r(y)} Q${r(x + side * len * 0.25)} ${r(y - 2.5)} ${r(mx)} ${r(my)} T${r(ex)} ${r(ey)}`
}

/** 솜털: 깃 밑동 양옆 (사진처럼 오른쪽이 더 풍성하다) */
const DOWN = (() => {
  const lines: string[] = []
  for (let i = 0; i < 30; i++) {
    const y = 182 + jitter(i) * 28
    const x = rachisX(Math.min(y, 207)) - 1 + jitter(i + 7) * 3
    lines.push(wisp(i, x, y, 1, 8 + jitter(i + 13) * 18, 2 + jitter(i + 29) * 16))
  }
  for (let i = 0; i < 18; i++) {
    const y = 168 + jitter(i + 300) * 34
    const x = 14 + ((y - 168) / 34) * 18 + jitter(i + 310) * 4
    lines.push(wisp(i + 50, x, y, -1, 5 + jitter(i + 320) * 9, 1 + jitter(i + 330) * 10))
  }
  return lines.join(' ')
})()

export function Feather({ className, style }: { className?: string; style?: CSSProperties }) {
  const id = `feather-${useId().replace(/:/g, '')}`
  return (
    <svg
      viewBox="0 0 70 262"
      fill="none"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={style}
    >
      <defs>
        {/* 가로: 깃대 쪽이 가장 밝고 양 가장자리로 갈수록 투명하게 */}
        <linearGradient id={`${id}-x`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="66" y2="0">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.82" />
          <stop offset="0.6" stopColor="currentColor" stopOpacity="1" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0.88" />
        </linearGradient>
        {/* 세로: 밑동으로 갈수록 엷게 (솜털과 자연스럽게 이어지도록) */}
        <linearGradient id={`${id}-y`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="206">
          <stop offset="0.75" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.55" />
        </linearGradient>
        <mask id={`${id}-fade`} maskUnits="userSpaceOnUse" x="0" y="0" width="70" height="262">
          <rect width="70" height="262" fill={`url(#${id}-y)`} />
        </mask>
        <clipPath id={`${id}-clip`}>
          <path d={VANE_PATH} />
        </clipPath>
      </defs>

      <g mask={`url(#${id}-fade)`}>
        {/* 깃 바탕과 부드러운 가장자리 */}
        <path d={VANE_PATH} fill={`url(#${id}-x)`} />
        <path d={VANE_PATH} stroke="currentColor" strokeOpacity={0.35} strokeWidth={0.8} strokeLinejoin="round" />
        {/* 잔결: 어두운 결로 사진 같은 결 무늬 */}
        <path d={BARBS} clipPath={`url(#${id}-clip)`} stroke="#000" strokeOpacity={0.07} strokeWidth={0.35} />
        <path d={STREAKS} clipPath={`url(#${id}-clip)`} stroke="currentColor" strokeOpacity={0.35} strokeWidth={0.6} />
      </g>

      {/* 솜털: 가늘고 엷게 */}
      <path d={DOWN} stroke="currentColor" strokeOpacity={0.32} strokeWidth={0.22} />

      {/* 깃촉: 반투명한 관 */}
      <path d={QUILL_PATH} stroke="currentColor" strokeOpacity={0.4} strokeWidth={2.4} />
      <path d={QUILL_PATH} stroke="currentColor" strokeOpacity={0.5} strokeWidth={0.9} />

      {/* 깃대: 은은한 빛 + 가장 밝은 흰 선 */}
      <path d={RACHIS_PATH} stroke="currentColor" strokeOpacity={0.35} strokeWidth={2.6} />
      <path d={RACHIS_PATH} stroke="currentColor" strokeWidth={1.3} />
    </svg>
  )
}
