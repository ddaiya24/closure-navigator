import { Feather } from 'lucide-react'
import type { ReactNode } from 'react'
import { FeatureSymbol, type FeatureKey } from './FeatureSymbol'

interface PageHeroProps {
  /** 그 화면이 어느 기능인지 — 오른쪽 상징 그림을 고른다. 기능 화면이 아니면(로그인 등) 비우고, 그때는 깃털 로고를 그린다 */
  feature?: FeatureKey
  /** 제목 위 작은 알약 라벨 (예: '폐업 로드맵') */
  eyebrow: string
  title: ReactNode
  lead?: ReactNode
  /** 제목 아래 버튼 등 (흰 알약 버튼 .hero-button 권장) */
  actions?: ReactNode
  /** 진행 막대처럼 띠 아래쪽에 붙는 내용 */
  children?: ReactNode
}

/**
 * 화면 머리 띠 (Stitch 디자인, 2026-11-25). 모든 기능 화면 맨 위에 같은 모양으로 쓴다.
 * 짙은 초록 바탕, 알약 라벨 + 큰 제목 + 설명, 오른쪽 끝 큰 원 안에 기능 상징 그림. 스타일은 globals.css의 .page-hero.
 */
export function PageHero({ feature, eyebrow, title, lead, actions, children }: PageHeroProps) {
  return (
    <section className="page-hero">
      <div className="page-hero__arc" aria-hidden="true">
        {feature ? (
          <FeatureSymbol feature={feature} />
        ) : (
          <Feather size={112} strokeWidth={1.25} className="text-brand-200" aria-hidden="true" />
        )}
      </div>
      <div className="page-hero__inner">
        <div className="page-hero__text">
          <span className="page-hero__eyebrow">{eyebrow}</span>
          <h1 className="page-hero__title">{title}</h1>
          {lead && <p className="page-hero__lead">{lead}</p>}
        </div>
        {actions && <div className="page-hero__actions">{actions}</div>}
        {children}
      </div>
    </section>
  )
}
