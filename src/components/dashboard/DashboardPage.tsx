'use client'

import { Bell, LogOut } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { useRoadmapProgress, useRoadmapView, countOverdueByLevel, type RelatedLinks, type RoadmapItem } from '@/components/roadmap'
import { useDiagnosis } from '@/components/shared/hooks/useDiagnosis'
import { useAppToast } from '@/components/shared/hooks/useAppToast'
import { UNAVAILABLE_MESSAGE } from '@/components/shared/appMenu'
import { useSupportOverview } from '@/components/support'
import { roadmapSchedules, type PersonalSchedule } from '@/lib/calendar'
import {
  dDayText,
  formatFullDate,
  pickUpcomingSchedules,
  summarizeDisposal,
  type DashboardSchedule,
} from '@/lib/dashboard'
import { daysBetween, todayString } from '@/lib/shared/deadline'
import type { Diagnosis } from '@/lib/shared/diagnosis'
import { ROUTES } from '@/lib/shared/routes'
import type { StructuredProgramEntry } from '@/lib/support'
import { CommunityCard, DisposalCard, ScheduleCard } from './ActivityCards'
import {
  useDisposalSession,
  useFinanceSnapshot,
  useHydrated,
  usePersonalSchedules,
  useRecentPosts,
  type Loadable,
} from './hooks/useDashboardSources'
import { RoadmapCard, SettlementCard, SupportCard, type RoadmapOverview, type SupportOverviewData } from './SummaryCards'
import { PillLink } from './ui'

const RECENT_POST_LIMIT = 3

/**
 * 대시보드 (/dashboard). 기능마다 저장된 실제 데이터를 모아 한 화면에 보여 준다 (Stitch 디자인 dashboard/feather_close_1·2).
 * - 로드맵·캘린더와 같은 할 일 목록을 쓰도록 지원제도 할 일(extraItems)을 같은 방법으로 더한다
 * - 모든 데이터가 브라우저 저장소에 있어서, 서버 HTML과 첫 화면은 '불러오는 중'으로 그린다
 * @param structured AI 구조화 공고 (page.tsx가 서버에서 읽어 넘김). 로드맵·지원제도 화면과 같은 제도로 판정하려고 받는다
 */
export function DashboardPage({ structured }: { structured?: readonly StructuredProgramEntry[] }) {
  const hydrated = useHydrated()
  const { diagnosis } = useDiagnosis()
  const support = useSupportOverview(structured)
  const finance = useFinanceSnapshot()
  const personal = usePersonalSchedules()
  const disposalSession = useDisposalSession()
  const posts = useRecentPosts(RECENT_POST_LIMIT)
  const showToast = useAppToast()

  const supportData: Loadable<SupportOverviewData | null> = !hydrated
    ? 'loading'
    : support.groups && support.estimate
      ? { groups: support.groups, estimate: support.estimate }
      : null
  const disposal = disposalSession === 'loading' ? 'loading' : summarizeDisposal(disposalSession)

  const body = (roadmap: RoadmapData | null) => (
    <DashboardBody
      diagnosis={hydrated ? diagnosis : undefined}
      roadmap={hydrated ? roadmap : 'loading'}
      personal={personal}
      onUnavailable={() => showToast(UNAVAILABLE_MESSAGE)}
    >
      {{
        settlement: <SettlementCard finance={finance} />,
        support: <SupportCard support={supportData} />,
        disposal: <DisposalCard disposal={disposal} />,
        community: <CommunityCard recent={posts} />,
      }}
    </DashboardBody>
  )

  return (
    // 왼쪽 메뉴는 앱 공용 사이드바(AppShell)가 그린다 (2026-11-30)
    <div className="mx-auto flex max-w-[1348px] flex-col gap-5 p-4 lg:p-6">
        {hydrated && diagnosis ? (
          <WithRoadmap diagnosis={diagnosis} extraItems={support.links.extraItems} relatedLinks={support.links.relatedLinks}>
            {body}
          </WithRoadmap>
        ) : (
          body(null)
        )}
    </div>
  )
}

interface RoadmapData {
  overview: RoadmapOverview
  /** 캘린더와 같은 방법(roadmapSchedules)으로 만든 로드맵 할 일 일정 */
  schedules: DashboardSchedule[]
}

/** 진단 정보가 있을 때만 로드맵을 계산한다 (훅을 조건부로 부르지 않으려고 컴포넌트로 나눔) */
function WithRoadmap({
  diagnosis,
  extraItems,
  relatedLinks,
  children,
}: {
  diagnosis: Diagnosis
  extraItems: readonly RoadmapItem[]
  relatedLinks: RelatedLinks
  children: (roadmap: RoadmapData) => ReactNode
}) {
  const { progress } = useRoadmapProgress()
  const view = useRoadmapView(diagnosis, progress, extraItems, relatedLinks)

  const data = useMemo<RoadmapData>(() => {
    const current = view.groups.find((group) => {
      const rate = view.stageProgress.get(group.stage.id)
      return rate !== undefined && rate.total > 0 && rate.done < rate.total
    })
    const overdue = countOverdueByLevel(view.overdue)
    return {
      overview: {
        currentStage: current ? `${current.stage.order}단계 ${current.stage.title}` : null,
        percent: view.overall.percent,
        done: view.overall.done,
        total: view.overall.total,
        // 로드맵 요약 카드와 같은 '마감 임박' (이번 주 할 일 중 꼭 지켜야 하는 기한, 2026-11-30)
        dueSoon: view.urgent.length,
        overdueRequired: overdue.required,
        overdueRecommended: overdue.recommended,
      },
      schedules: roadmapSchedules(view, progress).map((row) => ({
        id: row.id,
        title: row.title,
        date: row.date,
        category: row.category,
        status: row.status,
        source: 'roadmap' as const,
      })),
    }
  }, [view, progress])

  return children(data)
}

function personalToSchedule(row: PersonalSchedule): DashboardSchedule {
  return {
    id: row.id,
    title: row.title,
    date: row.date,
    category: row.category,
    status: row.completed ? 'done' : 'todo',
    source: 'personal',
  }
}

function DashboardBody({
  diagnosis,
  roadmap,
  personal,
  onUnavailable,
  children,
}: {
  /** undefined = 아직 저장소를 읽기 전 */
  diagnosis: Diagnosis | null | undefined
  roadmap: Loadable<RoadmapData | null>
  personal: Loadable<PersonalSchedule[]>
  onUnavailable: () => void
  children: { settlement: ReactNode; support: ReactNode; disposal: ReactNode; community: ReactNode }
}) {
  const today = todayString()

  const upcoming: Loadable<DashboardSchedule[]> =
    roadmap === 'loading' || personal === 'loading'
      ? 'loading'
      : pickUpcomingSchedules([...(roadmap?.schedules ?? []), ...personal.map(personalToSchedule)], today)

  return (
    <main className="flex min-w-0 flex-1 flex-col gap-5">
      <section aria-label="대시보드 머리글" className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <DashboardGreeting diagnosis={diagnosis} today={today} />
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="알림 보기"
            title="알림 보기"
            onClick={onUnavailable}
            className="app-focus flex size-11 items-center justify-center rounded-full border border-line bg-card text-ink-soft shadow-[0_2px_8px_rgba(22,85,64,0.04)] hover:text-brand-700"
          >
            <Bell size={21} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <PillLink href={ROUTES.diagnosisEdit} variant="outline">
            진단 정보 수정
          </PillLink>
          {/* 로그인 기능이 아직 없어 이름만 '로그아웃'이고, 누르면 홈(랜딩)으로 간다 (2026-11-30) */}
          <PillLink href={ROUTES.home} variant="outline">
            <LogOut size={16} strokeWidth={1.75} aria-hidden="true" className="mr-1.5" />
            로그아웃
          </PillLink>
        </div>
      </section>

      <section aria-label="핵심 현황 요약" className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <RoadmapCard overview={roadmap === 'loading' ? 'loading' : (roadmap?.overview ?? null)} />
        {children.settlement}
        {children.support}
      </section>

      <section aria-label="일정과 진행 현황" className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-3">
        <ScheduleCard
          rows={upcoming}
          today={today}
          hasSource={Boolean(diagnosis) || (personal !== 'loading' && personal.length > 0)}
        />
        <div className="flex flex-col gap-5">
          {children.disposal}
          {children.community}
        </div>
      </section>
    </main>
  )
}

function DashboardGreeting({ diagnosis, today }: { diagnosis: Diagnosis | null | undefined; today: string }) {
  if (!diagnosis) {
    return (
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-[28px] leading-tight font-extrabold tracking-[-0.025em] text-ink lg:text-[32px]">
          사장님, 반가워요
        </h1>
        <p className="text-sm text-ink-soft">
          {diagnosis === undefined ? '저장된 정보를 불러오는 중이에요…' : '상황 진단을 하면 내 폐업 현황을 한눈에 보여 드려요'}
        </p>
      </div>
    )
  }
  const daysLeft = daysBetween(today, diagnosis.closureDate)
  const name = diagnosis.businessName?.trim()
  return (
    <div className="flex flex-col gap-1">
      <h1 className="tabular font-display text-[28px] leading-tight font-extrabold tracking-[-0.025em] text-ink lg:text-[32px]">
        {name ? `${name} 사장님` : '사장님'}, {daysLeft >= 0 ? '폐업까지' : '폐업일부터'}{' '}
        <span className="text-brand-700">{dDayText(daysLeft)}</span>
      </h1>
      <p className="tabular text-sm text-ink-soft">폐업 예정일 {formatFullDate(diagnosis.closureDate)}</p>
    </div>
  )
}
