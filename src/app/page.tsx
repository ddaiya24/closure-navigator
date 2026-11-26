import Link from 'next/link'
import { FeatureSymbol, type FeatureKey } from '@/components/shared/FeatureSymbol'
import { STAGES } from '@/lib/roadmap'
import { ROUTES } from '@/lib/shared/routes'

/**
 * 홈 화면 (Stitch 디자인, 2026-11-25). 기능 소개와 각 기능 화면으로 가는 링크만 있다.
 * 진단·저장 같은 기능은 없다: '상황 진단 시작하기'는 로드맵(첫 방문이면 진단 양식이 먼저 나온다)으로 간다.
 */
const FEATURES: { feature: FeatureKey; href: string; title: string; text: string; first?: boolean }[] = [
  { feature: 'roadmap', href: ROUTES.roadmap, title: '폐업 로드맵', text: '내 상황에 맞는 절차를 순서대로, 빠짐없이', first: true },
  { feature: 'support', href: ROUTES.supportMatching, title: '지원제도 매칭', text: '받을 수 있는 지원을 조건에 맞춰 찾아드려요' },
  { feature: 'calendar', href: ROUTES.calendar, title: '마감 캘린더', text: '신고·신청 마감일을 한눈에, 놓치지 않게' },
  { feature: 'disposal', href: ROUTES.disposal, title: '물품 정리', text: '매장 사진으로 처분할 집기 목록과 판매글을 정리해요' },
  { feature: 'finance', href: ROUTES.simulator, title: '재무·세금 시뮬레이터', text: '폐업 후 남는 돈과 세금 신고 일정을 계산해요' },
  { feature: 'community', href: ROUTES.community, title: '커뮤니티', text: '물건을 나누고 궁금한 점을 다른 사장님께 물어요' },
]

const STATS = [
  { value: `${STAGES.length}단계`, label: '폐업 로드맵' },
  { value: '맞춤', label: '지원제도 매칭' },
  { value: 'D-day', label: '마감 캘린더' },
  { value: '사진', label: '처분 물품 정리' },
]

const STEPS = [
  { title: '상황 진단', text: '업종, 임대차 계약, 직원 유무 등 몇 가지 질문에 답하면 지금 상황을 정리해 드려요' },
  { title: '맞춤 로드맵', text: '폐업 신고부터 세금 정리까지 필요한 절차와 마감일을 순서대로 안내해요' },
  { title: '지원 신청', text: '철거비, 재기 지원 등 내 조건에 맞는 지원제도를 놓치지 않고 신청해요' },
]

export default function Home() {
  return (
    <>
      <section className="relative overflow-hidden bg-hero text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/2 size-[1600px] translate-x-[-50%] translate-y-[48%] rounded-full bg-hero-arc"
        />
        <div className="relative mx-auto flex max-w-[1120px] flex-col items-center px-6 pt-14 pb-14 text-center md:pt-20 md:pb-16">
          <span className="mb-6 inline-flex rounded-full border border-on-hero-muted px-4 py-1.5 text-xs font-medium text-on-hero-muted">
            소상공인 폐업 정리 서비스
          </span>
          <h1 className="mb-6 text-[32px] leading-[42px] font-bold tracking-[-0.6px] text-balance md:text-[54px] md:leading-[68px] md:tracking-[-1.2px]">
            폐업, 혼자 정리하지 마세요
            <br />
            지금, 폐업 내비게이터에서
          </h1>
          <p className="mb-10 max-w-xl text-[17px] leading-[27px] text-pretty text-on-hero-muted">
            내 상황에 맞는 폐업 절차와 받을 수 있는 지원제도를 진단 한 번으로 정리해 드려요
          </p>
          <Link href={ROUTES.roadmap} className="hero-button mb-16 px-8 py-4 text-[15px] md:mb-20">
            상황 진단 시작하기
          </Link>
          <dl className="grid w-full grid-cols-2 rounded-[20px] border border-brand-500 bg-hero-arc lg:grid-cols-4">
            {STATS.map((stat, i) => (
              <div
                key={stat.label}
                className={`flex flex-col-reverse items-center gap-1 px-6 py-6 ${i % 2 === 1 ? 'border-l border-brand-500' : ''} ${
                  i >= 2 ? 'border-t border-brand-500 lg:border-t-0' : ''
                } ${i === 2 ? 'lg:border-l' : ''}`}
              >
                <dt className="text-sm text-on-hero-muted">{stat.label}</dt>
                <dd className="text-[30px] leading-10 font-bold tabular-nums">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <main>
        <section className="mx-auto max-w-[1120px] px-6 pt-20 pb-16 md:pt-24 md:pb-24" aria-labelledby="home-features">
          <div className="mb-12 flex flex-col gap-2 md:mb-14">
            <h2 id="home-features" className="text-[32px] leading-[42px] font-bold tracking-[-0.5px] md:text-[44px] md:leading-[56px]">
              폐업 내비게이터가 함께하는 일
            </h2>
            <p className="text-[17px] leading-[27px] text-ink-soft">
              서류처럼 정확한 절차 안내부터 놓치기 쉬운 지원금 신청까지 차분하게 동행합니다
            </p>
          </div>
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <li key={f.feature}>
                <Link
                  href={f.href}
                  className={`app-focus group relative flex h-full min-h-[320px] flex-col justify-between gap-6 rounded-[20px] border bg-card p-6 transition-colors hover:border-brand-600 ${
                    f.first ? 'border-brand-600' : 'border-line'
                  }`}
                >
                  {f.first && (
                    <span className="absolute top-5 right-5 rounded-full bg-brand-600 px-2.5 py-1 text-xs font-medium text-white">
                      가장 먼저
                    </span>
                  )}
                  <div className={`flex flex-col gap-2 ${f.first ? 'pr-20' : ''}`}>
                    <h3 className="text-lg font-semibold text-ink">{f.title}</h3>
                    <p className="text-sm text-ink-muted">{f.text}</p>
                  </div>
                  <div className="flex items-center justify-center py-2">
                    <FeatureSymbol feature={f.feature} />
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 group-hover:text-brand-700">
                    바로 가기 <span aria-hidden="true">→</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="mx-auto max-w-[1120px] px-6 pb-16 md:pb-24" aria-label="이용 순서">
          <ol className="grid gap-8 rounded-[20px] border border-line bg-card p-8 md:grid-cols-3 md:p-10">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex flex-col gap-2">
                <span className="font-mono text-[30px] leading-10 font-semibold text-brand-600">{i + 1}</span>
                <h3 className="text-lg font-semibold text-ink">{step.title}</h3>
                <p className="text-sm leading-relaxed text-ink-soft">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto max-w-[1120px] px-6 pb-20 md:pb-24">
          <div className="relative overflow-hidden rounded-[20px] bg-hero px-8 py-12 text-white md:px-12 md:py-16">
            <div aria-hidden="true" className="pointer-events-none absolute -right-24 -bottom-40 size-[420px] rounded-full bg-hero-arc" />
            <div className="relative flex flex-col items-start gap-8">
              <h2 className="text-[30px] leading-10 font-bold tracking-[-0.5px] md:text-[44px] md:leading-[56px]">
                정리가 끝나야 새로 시작할 수 있어요
              </h2>
              <Link href={ROUTES.roadmap} className="hero-button px-8 py-4 text-[15px]">
                상황 진단 시작하기
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-2 px-6 py-8 text-sm text-ink-muted md:flex-row md:justify-between">
          <span>폐업 내비게이터 · 소상공인 폐업·재기 지원 안내</span>
          <span>안내는 참고용이며, 최종 기한과 조건은 관할 기관에서 확인해 주세요</span>
        </div>
      </footer>
    </>
  )
}
