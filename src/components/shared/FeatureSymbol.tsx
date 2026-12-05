import { useId, type CSSProperties } from 'react'

/**
 * 기능별 상징 그림. 화면 머리 띠(PageHero) 오른쪽 원 안에 그린다. 장식이라 화면 읽기 프로그램에는 숨긴다.
 * 2026-12-05: 홈 기능 카드의 움직이는 아이콘(src/components/landing/FeatureIcon.tsx)이 멈춘 뒤 모양과 똑같이 바꿨다.
 * 움직임은 없다. 모양·색을 고치면 FeatureIcon.tsx·FeatureIcon.module.css도 같이 고친다.
 * - roadmap: 이어진 원 3개 (앞의 두 단계 진행)
 * - support: 겹친 원 2개, 겹친 곳만 채움 (내 조건과 제도 조건이 맞는 곳)
 * - calendar: 3×3 날짜 칸, 가운데 줄 마지막 칸이 마감일
 * - disposal: 위로 갈수록 작아지며 쌓인 상자 3개
 * - finance: 높아지는 막대 3개
 * - community: 모인 원 3개
 */
export type FeatureKey = 'roadmap' | 'support' | 'calendar' | 'disposal' | 'finance' | 'community'

const C = {
  strong: 'var(--color-brand-600)',
  mid: 'var(--color-brand-500)',
  soft: 'var(--color-brand-200)',
  pale: 'var(--color-brand-100)',
  line: 'var(--color-line-strong)',
} as const

const fill = (color: string): CSSProperties => ({ fill: color })
const stroke = (color: string): CSSProperties => ({ stroke: color, strokeWidth: 1.5, fill: 'none' })
/** 연한 채움 + 테두리 (FeatureIcon.module.css의 .pale) */
const paleBox: CSSProperties = { fill: C.pale, stroke: C.line, strokeWidth: 1.5 }

export function FeatureSymbol({ feature, size = 144 }: { feature: FeatureKey; size?: number }) {
  // useId 값에는 url(#…)에서 쓸 수 없는 글자가 섞일 수 있어 걸러 낸다
  const clipId = `fs-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      style={{ overflow: 'visible' }}
    >
      {renderSymbol(feature, clipId)}
    </svg>
  )
}

function renderSymbol(feature: FeatureKey, clipId: string) {
  switch (feature) {
    case 'roadmap':
      return (
        <>
          <line x1="37.75" y1="60" x2="46.25" y2="60" style={stroke(C.strong)} />
          <line x1="73.75" y1="60" x2="82.25" y2="60" style={stroke(C.soft)} />
          <circle cx="24" cy="60" r="13" style={{ ...stroke(C.strong), fill: C.strong }} />
          <circle cx="60" cy="60" r="13" style={{ ...stroke(C.strong), fill: C.strong }} />
          <circle cx="96" cy="60" r="13" style={{ ...stroke(C.soft), fill: C.soft }} />
        </>
      )

    case 'support':
      return (
        <>
          <defs>
            <clipPath id={clipId}>
              <circle cx="48" cy="60" r="26" />
            </clipPath>
          </defs>
          <circle cx="48" cy="60" r="26" style={paleBox} />
          <circle cx="72" cy="60" r="26" style={paleBox} fillOpacity="0.6" />
          <circle cx="72" cy="60" r="26" style={fill(C.strong)} clipPath={`url(#${clipId})`} />
        </>
      )

    case 'calendar': {
      // 24×24 칸, 간격 8: 칸 왼쪽 위 = 16 + 32 × 순서. 마감일은 가운데 줄 마지막 칸
      const cells = []
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          const deadline = row === 1 && col === 2
          cells.push(
            <rect
              key={`${row}-${col}`}
              x={16 + col * 32}
              y={16 + row * 32}
              width="24"
              height="24"
              rx="6"
              style={fill(deadline ? C.strong : C.pale)}
            />,
          )
        }
      }
      return <>{cells}</>
    }

    case 'community':
      return (
        <>
          <circle cx="77" cy="68" r="20" style={fill(C.soft)} />
          <circle cx="43" cy="68" r="20" style={fill(C.mid)} />
          <circle cx="60" cy="40" r="20" style={fill(C.strong)} />
        </>
      )

    case 'finance':
      return (
        <>
          <rect x="27" y="68" width="18" height="28" rx="6" style={fill(C.soft)} />
          <rect x="51" y="48" width="18" height="48" rx="6" style={fill(C.soft)} />
          <rect x="75" y="28" width="18" height="68" rx="6" style={fill(C.strong)} />
          <line x1="16" y1="96.75" x2="104" y2="96.75" style={stroke(C.line)} />
        </>
      )

    case 'disposal':
      return (
        <>
          <line x1="10" y1="102.75" x2="110" y2="102.75" style={stroke(C.line)} />
          <rect x="16" y="78" width="60" height="24" rx="6" style={fill(C.soft)} />
          <rect x="36.75" y="52.75" width="46.5" height="22.5" rx="6" style={paleBox} />
          <rect x="56" y="26" width="36" height="24" rx="6" style={fill(C.strong)} />
        </>
      )
  }
}
