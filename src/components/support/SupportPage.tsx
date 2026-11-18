import Link from 'next/link'
import { ROUTES } from '@/lib/shared/routes'
import './styles/support.css'

/**
 * 지원제도 매칭 화면 (자리 표시).
 * 진단 정보에 맞는 정부·공공 지원제도를 찾아 보여 주는 화면이 들어올 자리다.
 * 상태·브라우저 저장소를 쓰게 되면 맨 위에 'use client'를 붙인다.
 */
export function SupportPage() {
  return (
    <main className="sp-page">
      <div className="sp-container">
        <header className="sp-header">
          <h1 className="sp-header__title">지원제도 매칭</h1>
          <p className="sp-header__lead">내 상황에 맞는 폐업 지원제도를 찾아 드려요.</p>
        </header>

        <section className="sp-card" aria-labelledby="sp-placeholder-title">
          <h2 id="sp-placeholder-title" className="sp-card__title">
            준비 중이에요
          </h2>
          <p className="sp-muted">
            상황 진단 정보를 바탕으로 받을 수 있는 지원제도와 신청 기한을 이곳에서 안내할 예정이에요.
          </p>
          <Link className="sp-link" href={ROUTES.roadmap}>
            폐업 로드맵으로 가기 →
          </Link>
        </section>
      </div>
    </main>
  )
}
