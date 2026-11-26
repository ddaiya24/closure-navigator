import { useId } from 'react'

/**
 * 기능별 상징 그림 (Stitch 디자인, 2026-11-25).
 * 같은 기능은 홈 카드와 화면 머리 띠에서 같은 그림을 쓴다. 장식이라 화면 읽기 프로그램에는 숨긴다.
 * - roadmap: 이어진 원 3개 (지난 단계 · 지금 단계 · 다음 단계)
 * - support: 겹친 원 2개 (내 조건과 제도 조건이 겹치는 곳)
 * - calendar: 3×3 날짜 칸 (가운데가 오늘)
 * - disposal: 쌓인 상자 3개
 * - finance: 높이가 다른 막대 3개
 * - community: 겹친 말풍선 원 3개
 */
export type FeatureKey = 'roadmap' | 'support' | 'calendar' | 'disposal' | 'finance' | 'community'

/** card: 흰 카드 위 / hero: 짙은 초록 머리 띠 위 */
type Tone = 'card' | 'hero'

const PALETTE = {
  card: { strong: '#1d6b52', soft: '#b0d1c0', pale: '#d7e8df', empty: '#ffffff', line: '#d3d3cb' },
  hero: { strong: '#1d6b52', soft: '#b0d1c0', pale: '#d7e8df', empty: '#165540', line: '#b0d1c0' },
} as const

export function FeatureSymbol({ feature, tone = 'card' }: { feature: FeatureKey; tone?: Tone }) {
  const c = PALETTE[tone]
  const clipId = useId()
  const svg = { fill: 'none', xmlns: 'http://www.w3.org/2000/svg', 'aria-hidden': true, focusable: false } as const

  switch (feature) {
    case 'roadmap':
      return (
        <svg width="168" height="72" viewBox="0 0 168 72" {...svg}>
          <line x1="44" y1="36" x2="66" y2="36" stroke={c.line} strokeWidth="1.5" />
          <line x1="102" y1="36" x2="124" y2="36" stroke={c.line} strokeWidth="1.5" />
          <circle cx="26" cy="36" r="18" fill={c.strong} />
          <circle cx="84" cy="36" r="18" fill={c.soft} />
          <circle cx="142" cy="36" r="17.25" fill={c.empty} stroke={c.line} strokeWidth="1.5" />
        </svg>
      )
    case 'support':
      return (
        <svg width="160" height="96" viewBox="0 0 160 96" {...svg}>
          <defs>
            <clipPath id={clipId}>
              <circle cx="60" cy="48" r="34" />
            </clipPath>
          </defs>
          <circle cx="60" cy="48" r="33.25" stroke={c.line} strokeWidth="1.5" />
          <circle cx="100" cy="48" r="33.25" stroke={c.line} strokeWidth="1.5" />
          <circle cx="100" cy="48" r="34" fill={c.strong} clipPath={`url(#${clipId})`} />
        </svg>
      )
    case 'calendar':
      return (
        <svg width="112" height="112" viewBox="0 0 112 112" {...svg}>
          {[14, 45, 76].flatMap((y) =>
            [14, 45, 76].map((x) => {
              const today = x === 45 && y === 45
              return (
                <rect
                  key={`${x}-${y}`}
                  x={x}
                  y={y}
                  width="22"
                  height="22"
                  rx="4"
                  fill={today ? c.strong : c.pale}
                  stroke={today && tone === 'hero' ? c.line : undefined}
                  strokeWidth={today && tone === 'hero' ? 1.5 : undefined}
                />
              )
            }),
          )}
        </svg>
      )
    case 'disposal':
      return (
        <svg width="136" height="116" viewBox="0 0 136 116" {...svg}>
          <rect x="34" y="68" width="84" height="28" rx="6" fill={c.empty} stroke={c.line} strokeWidth="1.5" />
          <rect x="24" y="42" width="84" height="28" rx="6" fill={c.pale} />
          <rect x="14" y="16" width="84" height="28" rx="6" fill={c.strong} />
        </svg>
      )
    case 'finance':
      return (
        <svg width="120" height="112" viewBox="0 0 120 112" {...svg}>
          <line x1="12" y1="96" x2="108" y2="96" stroke={c.line} strokeWidth="1.5" />
          <rect x="20" y="52" width="22" height="44" rx="4" fill={c.pale} />
          <rect x="49" y="20" width="22" height="76" rx="4" fill={c.strong} />
          <rect x="78" y="64" width="22" height="32" rx="4" fill={c.empty} stroke={c.line} strokeWidth="1.5" />
        </svg>
      )
    case 'community':
      return (
        <svg width="136" height="116" viewBox="0 0 136 116" {...svg}>
          <circle cx="46" cy="58" r="24" fill={c.empty} stroke={c.line} strokeWidth="1.5" />
          <circle cx="70" cy="44" r="24" fill={c.strong} />
          <circle cx="88" cy="64" r="24" fill={c.pale} />
        </svg>
      )
  }
}
