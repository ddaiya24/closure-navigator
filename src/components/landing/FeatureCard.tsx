'use client'

import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { FeatureIcon } from './FeatureIcon'
import type { FeatureIconVariant } from './featureIconData'
import { useIconPlayback } from './useIconPlayback'

interface FeatureCardProps {
  variant: FeatureIconVariant
  href: string
  title: string
  text: string
  /** '가장 먼저' 표시와 초록 테두리. 넓은 화면에서는 가로로 긴 카드 (글자 왼쪽, 아이콘 오른쪽) */
  first?: boolean
}

/**
 * 홈 화면 기능 소개 카드. 카드가 처음 화면에 들어오면 아이콘이 한 번 움직이고,
 * 그 뒤에는 마우스를 올리거나 키보드 포커스가 갈 때마다 처음부터 다시 움직인다.
 */
export function FeatureCard({ variant, href, title, text, first }: FeatureCardProps) {
  const { ref, run, active, replay } = useIconPlayback<HTMLAnchorElement>()

  return (
    <Link
      ref={ref}
      href={href}
      onMouseEnter={replay}
      onFocus={replay}
      className={`app-focus group flex h-full min-h-[280px] flex-col justify-between gap-6 rounded-[20px] border bg-card p-6 transition-colors hover:border-brand-600 ${
        first ? 'border-brand-600 lg:flex-row lg:items-center lg:gap-12 lg:px-10' : 'border-line'
      }`}
    >
      <div className={`flex flex-col gap-2 ${first ? 'lg:max-w-[360px]' : ''}`}>
        {first && <span className="text-xs leading-4 font-medium text-brand-600">가장 먼저</span>}
        <h3 className="text-card-title flex items-center gap-2 text-ink">
          {title}
          {/* 카드 전체가 링크라 '바로 가기' 글자 대신, 마우스·포커스가 오면 화살표만 보인다 */}
          <ArrowRight
            aria-hidden="true"
            size={16}
            strokeWidth={1.5}
            className="-translate-x-1 text-brand-600 opacity-0 transition-[opacity,transform] duration-150 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
          />
        </h3>
        <p className="text-sm text-ink-muted">{text}</p>
      </div>
      <div className={`flex items-center justify-center ${first ? 'lg:flex-1' : ''}`}>
        <FeatureIcon key={run} variant={variant} active={active} />
      </div>
    </Link>
  )
}
