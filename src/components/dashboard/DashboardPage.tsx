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
  isDashboardReady,
  pickUpcomingSchedules,
  summarizeDisposal,
  type DashboardSchedule,
  type DisposalOverview,
} from '@/lib/dashboard'
import { daysBetween, todayString } from '@/lib/shared/deadline'
import type { Diagnosis } from '@/lib/shared/diagnosis'
import { ROUTES } from '@/lib/shared/routes'
import type { StructuredProgramEntry } from '@/lib/support'
import { CommunityCard, DisposalCard, ScheduleCard } from './ActivityCards'
import { DashboardSkeleton } from './DashboardSkeleton'
import {
  useDisposalSession,
  useFinanceSnapshot,
  useHydrated,
  usePersonalSchedules,
  useRecentPosts,
  type FinanceSnapshot,
  type RecentPosts,
} from './hooks/useDashboardSources'
import { useEntrance } from './hooks/useEntrance'
import { RoadmapCard, SettlementCard, SupportCard, type RoadmapOverview, type SupportOverviewData } from './SummaryCards'
import { PillLink } from './ui'

const RECENT_POST_LIMIT = 3

/**
 * 대시보드 (/dashboard). 기능마다 저장된 실제 데이터를 모아 한 화면에 보여 준다 (Stitch 디자인 dashboard/feather_close_1·2).
 * - 로드맵·캘린더와 같은 할 일 목록을 쓰도록 지원제도 할 일(extraItems)을 같은 방법으로 더한다
 * - 모든 데이터가 브라우저 저장소에 있어서, 모두 읽기 전(서버 HTML·첫 화면)에는 로딩 스켈레톤을 그리고
 *   준비되면(isReady) 실제 카드로 한 번에 바꾼다 (2026-12-01). 카드마다 따로 바뀌며 깜빡이지 않게.
 *   다음 단계의 등장 애니메이션은 실제 카드가 처음 그려질 때(= isReady가 true가 된 뒤) 시작한다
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

  // 진단 정보·로드맵 진행은 화면을 이어받는 즉시 읽히고, 나머지는 effect에서 따로 읽는다 → 모두 읽었을 때 준비
  const isReady = isDashboardReady(hydrated, [finance, personal, disposalSession, posts])
  const actions = <HeaderActions onUnavailable={() => showToast(UNAVAILABLE_MESSAGE)} />

  let content: ReactNode
  // isReady와 같은 조건이지만, 아래에서 각 값의 타입을 'loading'이 아닌 것으로 좁히려고 한 번 더 적는다
  if (!isReady || finance === 'loading' || personal === 'loading' || disposalSession === 'loading' || posts === 'loading') {
    // 진단 정보는 화면을 이어받는 즉시 알 수 있어 인사 문구 줄 수를 맞춘다 (서버 렌더링 때는 진단 정보가 있는 쪽으로 가정)
    content = <DashboardSkeleton actions={actions} twoLineGreeting={!hydrated || diagnosis !== null} />
  } else {
    const supportData: SupportOverviewData | null =
      support.groups && support.estimate ? { groups: support.groups, estimate: support.estimate } : null
    const body = (roadmap: RoadmapData | null) => (
      <DashboardBody
        diagnosis={diagnosis}
        roadmap={roadmap}
        personal={personal}
        finance={finance}
        support={supportData}
        disposal={summarizeDisposal(disposalSession)}
        posts={posts}
        actions={actions}
      />
    )
    content = diagnosis ? (
      <WithRoadmap diagnosis={diagnosis} extraItems={support.links.extraItems} relatedLinks={support.links.relatedLinks}>
        {body}
      </WithRoadmap>
    ) : (
      body(null)
    )
  }

  return (
    // 왼쪽 메뉴는 앱 공용 사이드바(AppShell)가 그린다 (2026-11-30). data-ready: 데이터 준비 여부 (등장 애니메이션·테스트용)
    <div className="mx-auto flex max-w-[1348px] flex-col gap-5 p-4 lg:p-6" data-ready={isReady ? 'true' : 'false'}>
      {content}
    </div>
  )
}

/** 머리글 오른쪽 버튼 (데이터와 상관없어 스켈레톤에서도 그대로 보인다) */
function HeaderActions({ onUnavailable }: { onUnavailable: () => void }) {
  return (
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

/**
 * 데이터가 준비된 뒤의 실제 대시보드. 데이터 준비 뒤에만(브라우저에서만) 그려지므로 여기서 등장 효과를 시작한다:
 * 인사 문구(+ 오른쪽 위 버튼) → 로드맵 → 정산 → 지원금 → 일정 → 물품 → 커뮤니티, 그다음 일정 표 행 (useEntrance)
 */
function DashboardBody({
  diagnosis,
  roadmap,
  personal,
  finance,
  support,
  disposal,
  posts,
  actions,
}: {
  diagnosis: Diagnosis | null
  roadmap: RoadmapData | null
  personal: PersonalSchedule[]
  finance: FinanceSnapshot | null
  support: SupportOverviewData | null
  disposal: DisposalOverview
  posts: RecentPosts
  actions: ReactNode
}) {
  const today = todayString()
  const entrance = useEntrance()
  const greeting = entrance.item('greeting')
  const upcoming = pickUpcomingSchedules([...(roadmap?.schedules ?? []), ...personal.map(personalToSchedule)], today)

  return (
    <main className="flex min-w-0 flex-1 flex-col gap-5">
      <section
        aria-label="대시보드 머리글"
        className={`flex flex-wrap items-center justify-between gap-4 pt-1 ${greeting.className}`}
        style={greeting.style}
      >
        <DashboardGreeting diagnosis={diagnosis} today={today} />
        {actions}
      </section>

      <section aria-label="핵심 현황 요약" className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <RoadmapCard overview={roadmap?.overview ?? null} motion={entrance.item('roadmap')} countDelay={entrance.delay('roadmap')} />
        <SettlementCard finance={finance} motion={entrance.item('settlement')} countDelay={entrance.delay('settlement')} />
        <SupportCard support={support} motion={entrance.item('support')} countDelay={entrance.delay('support')} />
      </section>

      <section aria-label="일정과 진행 현황" className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-3">
        <ScheduleCard
          rows={upcoming}
          today={today}
          hasSource={Boolean(diagnosis) || personal.length > 0}
          motion={entrance.item('schedule')}
          rowMotion={entrance.row}
        />
        <div className="flex flex-col gap-5">
          <DisposalCard disposal={disposal} motion={entrance.item('disposal')} />
          <CommunityCard recent={posts} motion={entrance.item('community')} />
        </div>
      </section>
    </main>
  )
}

function DashboardGreeting({ diagnosis, today }: { diagnosis: Diagnosis | null; today: string }) {
  if (!diagnosis) {
    return (
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-[28px] leading-tight font-extrabold tracking-[-0.025em] text-ink lg:text-[32px]">
          사장님, 반가워요
        </h1>
        <p className="text-sm text-ink-soft">
          상황 진단을 하면 내 폐업 현황을 한눈에 보여 드려요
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
