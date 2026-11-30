import { Feather } from 'lucide-react'
import Link from 'next/link'
import { FeatureCard, HeroEntrance, HeroPhone, Reveal, type FeatureIconVariant } from '@/components/landing'
// 미리보기 내용은 서버에서만 만든다 (로드맵·지원제도 데이터를 브라우저 코드에 싣지 않게)
import { PREVIEW_CONTENT } from '@/components/landing/preview/previewContent'
import { ROUTES } from '@/lib/shared/routes'

/**
 * 홈 화면 (Stitch 디자인, 2026-11-25). 기능 소개와 각 기능 화면으로 가는 링크만 있다.
 * 기능 카드 아이콘은 움직이는 FeatureIcon (@/components/landing, 2026-11-26).
 * 진단·저장 같은 기능은 없다: '상황 진단 시작하기'는 로드맵(첫 방문이면 진단 양식이 먼저 나온다)으로 간다.
 */
const FEATURES: { feature: FeatureIconVariant; href: string; title: string; text: string; first?: boolean }[] = [
  { feature: 'roadmap', href: ROUTES.roadmap, title: '폐업 로드맵', text: '내 상황에 맞는 절차를 순서대로, 빠짐없이', first: true },
  { feature: 'support', href: ROUTES.supportMatching, title: '지원제도 매칭', text: '받을 수 있는 지원을 조건에 맞춰 찾아드려요' },
  { feature: 'calendar', href: ROUTES.calendar, title: '마감 캘린더', text: '신고·신청 마감일을 한눈에, 놓치지 않게' },
  { feature: 'disposal', href: ROUTES.disposal, title: '물품 정리', text: '매장 사진으로 처분할 집기 목록과 판매글을 정리해요' },
  { feature: 'finance', href: ROUTES.simulator, title: '재무·세금 시뮬레이터', text: '폐업 후 남는 돈과 세금 신고 일정을 계산해요' },
  { feature: 'community', href: ROUTES.community, title: '커뮤니티', text: '물건을 나누고 궁금한 점을 다른 사장님께 물어요' },
]

const STEPS = [
  { title: '상황 진단', text: '업종, 임대차 계약, 직원 유무 등 몇 가지 질문에 답하면 지금 상황을 정리해 드려요' },
  { title: '맞춤 로드맵', text: '폐업 신고부터 세금 정리까지 필요한 절차와 마감일을 순서대로 안내해요' },
  { title: '지원 신청', text: '철거비, 재기 지원 등 내 조건에 맞는 지원제도를 놓치지 않고 신청해요' },
]

export default function Home() {
  return (
    <>
      {/*
        머리 띠: 가운데 1단 (라벨 → 제목 → 부제 → 버튼 → 휴대폰). 글자가 0/100/200/300ms로 나타난 뒤 폰이 아래에서 올라온다.
        폰은 머리 띠 아래 끝에 걸치고, 아래 약 30%는 다음 섹션(<main>, 위 모서리 40px)이 덮는다.
        main의 -mt는 폰 높이의 30%: 좁은 화면 폰 540px → 162px, 넓은 화면 627px → 188px (preview/PhoneFrame.tsx 크기와 맞춤)
      */}
      <section className="relative overflow-hidden bg-hero text-white">
        {/*
          흰 로고 (2026-11-30, 상단 바를 없애며 추가). 누르면 대시보드로.
          넓은 화면: 머리 띠 위 32px, 왼쪽은 본문 정렬선(최대 폭 1120px + 좌우 24px)에 맞춰 띄운다 (글자·애니메이션 위치는 그대로)
          좁은 화면: 가운데 라벨과 겹치지 않도록 띄우지 않고 맨 위 줄에 둔다
        */}
        <div className="relative z-10 mx-auto max-w-[1120px] px-6 pt-5 md:absolute md:inset-x-0 md:top-8 md:pt-0">
          <Link
            href={ROUTES.dashboard}
            aria-label="Feather Close 대시보드로 이동"
            className="app-focus text-card-title inline-flex items-center gap-2 rounded text-white"
          >
            <Feather size={20} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
            Feather Close
          </Link>
        </div>
        <HeroEntrance className="relative isolate mx-auto flex max-w-[1120px] flex-col items-center px-6 pt-12 text-center md:pt-16">
          <span className="hero-enter mb-4 text-sm leading-5 font-medium text-on-hero-muted [--enter-delay:0ms]">
            소상공인을 위한 폐업 정리 서비스
          </span>
          <h1 className="hero-enter text-hero-title mb-6 text-balance [--enter-delay:100ms]">
            폐업의 끝을, 조금 더 가볍게
          </h1>
          <p className="hero-enter mb-10 max-w-xl text-[17px] md:max-w-[720px] leading-[28px] text-pretty text-on-hero-muted [--enter-delay:200ms]">
            복잡한 폐업 절차부터 재무·세금, 지원제도까지 Feather Close가 새로운 시작을 함께 준비합니다.
          </p>
          <Link href={ROUTES.dashboard} className="hero-button hero-enter px-8 py-4 text-[15px] [--enter-delay:300ms]">
            내 폐업 계획 시작하기
          </Link>
          <HeroPhone content={PREVIEW_CONTENT} />
        </HeroEntrance>
      </section>

      <main className="relative z-10 -mt-[162px] rounded-t-[40px] bg-surface md:-mt-[188px]">
        <section className="mx-auto max-w-[1120px] px-6 pt-20 pb-16 md:pt-24 md:pb-24" aria-labelledby="home-features">
          <div className="mb-12 flex flex-col gap-2 md:mb-14">
            <h2 id="home-features" className="text-section-title-lg">
              Feather Close가 함께하는 일
            </h2>
            <p className="text-[17px] leading-[28px] text-ink-soft">
              서류처럼 정확한 절차 안내부터 놓치기 쉬운 지원금 신청까지 차분하게 동행합니다
            </p>
          </div>
          {/* 넓은 화면은 4열: 첫 줄 '폐업 로드맵'(3칸) + 지원제도, 둘째 줄 4장. 중간 폭(2열)은 같은 크기 */}
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f, i) => (
              <li key={f.feature} className={f.first ? 'lg:col-span-3' : undefined}>
                {/* 한 줄의 카드가 90ms 간격으로 차례로 나타난다 (첫 줄 0·1번, 둘째 줄 2~5번) */}
                <Reveal delay={(i < 2 ? i : i - 2) * 90}>
                  <FeatureCard variant={f.feature} href={f.href} title={f.title} text={f.text} first={f.first} />
                </Reveal>
              </li>
            ))}
          </ul>
        </section>

        <section className="mx-auto max-w-[1120px] px-6 pb-16 md:pb-24" aria-label="이용 순서">
          <ol className="grid gap-8 rounded-[20px] border border-line bg-card p-8 md:grid-cols-3 md:p-10">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex flex-col gap-2">
                {/* 단계 번호: 날짜 도장 모양의 테두리 + 글자 규칙의 숫자(Wanted Sans 700) */}
                <span className="text-figure-xs mb-2 self-start rounded-[4px] border border-line-strong bg-card px-1.5 text-ink-soft">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="text-card-title text-ink">{step.title}</h3>
                <p className="text-sm leading-relaxed text-ink-soft">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto max-w-[1120px] px-6 pb-20 md:pb-24">
          <div className="rounded-[20px] bg-hero px-8 py-12 text-white md:px-12 md:py-16">
            <div className="flex flex-col items-start gap-8">
              <h2 className="text-section-title-lg">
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
          <span>Feather Close · 소상공인 폐업·재기 지원 안내</span>
          <span>안내는 참고용이며, 최종 기한과 조건은 관할 기관에서 확인해 주세요</span>
        </div>
      </footer>
    </>
  )
}
