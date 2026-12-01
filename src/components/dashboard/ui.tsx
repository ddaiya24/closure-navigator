import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'

/**
 * 대시보드 카드 공통 조각 (Stitch 디자인 dashboard/feather_close_1·2).
 * 색은 앱 토큰으로 옮겼다: 디자인의 짙은 초록 #1E4D3A → brand-700, 연초록 #E3EFE8 → brand-50, 바탕 #F2F3F1 → surface.
 */

const CARD_SHADOW = 'shadow-[0_2px_12px_rgba(22,85,64,0.05)]'

export function Card({
  tone = 'light',
  className = '',
  labelledBy,
  skeleton = false,
  style,
  children,
}: {
  /** dark = 짙은 초록 바탕(메인 진행 카드) */
  tone?: 'light' | 'dark'
  className?: string
  /** 카드 제목 id (스켈레톤에는 없음) */
  labelledBy?: string
  /** 로딩 스켈레톤 카드: 화면 읽기 프로그램에서 숨긴다 (불러오는 중 안내는 따로 한 번) */
  skeleton?: boolean
  /** 등장 효과의 시작 지연 등 */
  style?: CSSProperties
  children: ReactNode
}) {
  const toneClass =
    tone === 'dark' ? 'bg-brand-700 text-white shadow-[0_4px_16px_rgba(22,85,64,0.18)]' : `bg-card ${CARD_SHADOW}`
  return (
    <article
      aria-labelledby={labelledBy}
      aria-hidden={skeleton || undefined}
      style={style}
      className={`flex flex-col gap-4 rounded-[var(--radius-panel)] p-6 ${toneClass} ${className}`}
    >
      {children}
    </article>
  )
}

/** 카드 제목 줄: 제목(과 아래 덧붙임) + 오른쪽 위 ↗ 이동 버튼 */
export function CardHeader({
  id,
  title,
  href,
  linkLabel,
  tone = 'light',
  children,
}: {
  id: string
  title: string
  href: string
  /** 화면 읽기용 이동 버튼 이름 (예: '폐업 로드맵으로 이동') */
  linkLabel: string
  tone?: 'light' | 'dark'
  children?: ReactNode
}) {
  const linkClass =
    tone === 'dark'
      ? 'bg-white/12 text-white hover:bg-white hover:text-brand-700'
      : 'bg-surface text-ink-soft hover:bg-brand-50 hover:text-brand-700'
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-2">
        <h2 id={id} className={`text-card-title ${tone === 'dark' ? 'text-white' : 'text-ink'}`}>
          {title}
        </h2>
        {children}
      </div>
      <Link
        href={href}
        aria-label={linkLabel}
        title={linkLabel}
        className={`app-focus flex size-9 shrink-0 items-center justify-center rounded-full transition-colors ${linkClass}`}
      >
        <ArrowUpRight size={18} strokeWidth={1.75} aria-hidden="true" />
      </Link>
    </div>
  )
}

/** 데이터가 없을 때의 점선 상자 (안내 문구 + 선택 버튼) */
export function EmptyBox({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-[var(--radius-box)] border-2 border-dashed border-line-strong bg-surface p-6 text-center">
      <p className="text-sm font-medium text-ink-soft">{children}</p>
      {action}
    </div>
  )
}

/** 알약 모양 버튼처럼 보이는 링크 */
export function PillLink({
  href,
  variant = 'primary',
  children,
}: {
  href: string
  variant?: 'primary' | 'outline' | 'onDark'
  children: ReactNode
}) {
  const variants = {
    primary: 'bg-brand-700 text-white hover:bg-brand-900',
    outline: 'border border-line-strong bg-card text-ink hover:bg-surface',
    onDark: 'bg-white text-brand-700 hover:bg-brand-50',
  }
  return (
    <Link
      href={href}
      className={`app-focus text-button inline-flex items-center justify-center rounded-full px-4 py-2.5 text-sm transition-colors ${variants[variant]}`}
    >
      {children}
    </Link>
  )
}

/** 본문 안의 글자 링크 ('추가 정보 입력하고 확인하기 →') */
export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="app-focus inline-flex items-center gap-1 self-start rounded text-sm font-semibold text-brand-700 underline-offset-4 hover:underline"
    >
      {children}
    </Link>
  )
}
