'use client'

import { PageHero } from '@/components/shared/PageHero'
import Link from 'next/link'
import { useMemo, type ReactNode } from 'react'
import { useDiagnosis } from '@/components/shared/hooks/useDiagnosis'
import { todayString } from '@/lib/shared/deadline'
import { ROUTES } from '@/lib/shared/routes'
import type { ProgramMatch, SupportProgram } from '@/lib/support/data/types'
import { estimateMatches, type SupportEstimate } from '@/lib/support/logic/estimate'
import { planExtraQuestions } from '@/lib/support/logic/extraQuestions'
import { formatWon } from '@/lib/support/logic/format'
import { applyConfirmed } from '@/lib/support/logic/confirmed'
import { getRecruitStatus, matchAll } from '@/lib/support/logic/match'
import type { StructuredProgramEntry } from '@/lib/support/logic/structuredPrograms'
import { ExtraQuestions } from './ExtraQuestions'
import { LatestAnnouncements } from './LatestAnnouncements'
import { ProgramCard } from './ProgramCard'
import { useHydrated } from './hooks/useHydrated'
import { useSupportChecklist } from './hooks/useSupportChecklist'
import { useSupportConfirmed } from './hooks/useSupportConfirmed'
import { useSupportExtraInfo } from './hooks/useSupportExtraInfo'
import { useSupportPrograms } from './hooks/useSupportPrograms'
import { useSyncSupportExports } from './hooks/useSyncSupportExports'
import './styles/support.css'
import { CountUp, RevealGroup } from '@/components/shared/motion'

/**
 * 지원제도 매칭 화면.
 * 진단 정보·추가 질문 답이 브라우저 저장소에 있으므로 클라이언트 컴포넌트다.
 * 판정은 모두 src/lib/support/logic의 함수로 한다.
 * @param structured AI 구조화 공고 (page.tsx가 서버에서 파일로 읽어 넘김). 없으면 직접 입력한 제도만 판정한다
 */
export function SupportPage({ structured }: { structured?: readonly StructuredProgramEntry[] }) {
  const hydrated = useHydrated()

  return (
    <main className="sp-page">
      <PageHero
        feature="support"
        eyebrow="지원제도 매칭"
        title="사장님이 확인해볼 지원제도"
        lead="상황 진단 정보를 바탕으로 받을 수 있는 폐업 지원제도를 찾아 드려요"
      />
      <div className="sp-container">

        {/* 서버 렌더링과 첫 화면을 같게: 저장값·오늘 날짜를 읽기 전에는 불러오는 중만 보여 준다 */}
        {hydrated ? (
          <SupportResults structured={structured} />
        ) : (
          <p className="sp-muted" role="status">
            저장된 정보를 불러오는 중이에요…
          </p>
        )}

        <p className="sp-footnote">
          판정은 입력한 정보와 공고 내용을 바탕으로 한 안내예요. 신청 전에 공고 원문과 운영 기관에서 꼭 확인해 주세요.
        </p>
      </div>
    </main>
  )
}

function SupportResults({ structured }: { structured?: readonly StructuredProgramEntry[] }) {
  const { diagnosis } = useDiagnosis()
  const { extraInfo, update } = useSupportExtraInfo()
  const { checklist, toggle } = useSupportChecklist()
  const { confirmed, setConfirmed } = useSupportConfirmed()
  const today = todayString()
  const { programs, latestLinks, announcementPrograms } = useSupportPrograms(structured)
  const programsById = useMemo(() => new Map<string, SupportProgram>(programs.map((p) => [p.id, p])), [programs])

  // 사용자가 '지원제도 확정'을 누른 제도는 '확인 필요'에서 '확정된 지원제도'(eligible)로 옮긴다
  const groups = useMemo(
    () => (diagnosis ? applyConfirmed(matchAll(programs, diagnosis, extraInfo, today), confirmed) : null),
    [programs, diagnosis, extraInfo, today, confirmed],
  )
  const plan = useMemo(() => (groups ? planExtraQuestions(groups.check, extraInfo) : null), [groups, extraInfo])
  const closedCount = programs.filter((p) => getRecruitStatus(p, today) === 'closed').length

  /** 예상 수령액: 확정된 지원만 / 확인 필요까지 포함 */
  const estimates = useMemo(
    () =>
      diagnosis && groups
        ? {
            eligible: estimateMatches(groups.eligible, programs, diagnosis, extraInfo),
            withCheck: estimateMatches([...groups.eligible, ...groups.check], programs, diagnosis, extraInfo),
          }
        : null,
    [programs, diagnosis, groups, extraInfo],
  )

  // 재무 시뮬레이터·캘린더가 읽는 사본(예상 수령액, 신청 마감일)을 갱신한다
  useSyncSupportExports(diagnosis, extraInfo, programs, confirmed)

  if (!diagnosis || !groups || !plan || !estimates) {
    return (
      <section className="sp-card" aria-labelledby="sp-need-diagnosis">
        <h2 id="sp-need-diagnosis" className="sp-card__title">
          먼저 상황 진단을 해 주세요
        </h2>
        <p className="sp-muted">업종, 폐업 예정일, 가입한 제도 같은 정보로 받을 수 있는 지원을 찾아요.</p>
        <Link className="sp-button" href={ROUTES.roadmap}>
          상황 진단 하러 가기
        </Link>
      </section>
    )
  }

  const renderCards = (matches: ProgramMatch[]) =>
    matches.map((match) => {
      const program = programsById.get(match.programId)
      if (!program) return null
      return (
        <ProgramCard
          key={program.id}
          program={program}
          match={match}
          today={today}
          latestLinks={latestLinks[program.id] ?? []}
          checked={checklist[program.id] ?? []}
          onToggleDocument={(item) => toggle(program.id, item)}
          onConfirmChange={(value) => setConfirmed(program.id, value)}
        />
      )
    })

  return (
    <RevealGroup className="contents">
      <section className="sp-card sp-summary" aria-label="요약">
        <div className="sp-summary__counts">
          <p className="sp-count sp-count--eligible">
            <span className="sp-count__label">확정된 지원제도</span>
            <span className="sp-count__value">
              <CountUp value={groups.eligible.length} countKey="support.eligible" format={(n) => `${n}개`} />
            </span>
          </p>
          <p className="sp-count sp-count--check">
            <span className="sp-count__label">확인 필요</span>
            <span className="sp-count__value">
              <CountUp value={groups.check.length} countKey="support.check" format={(n) => `${n}개`} />
            </span>
          </p>
        </div>
        <EstimateSummary
          estimate={groups.eligible.length > 0 ? estimates.eligible : estimates.withCheck}
          includesCheck={groups.eligible.length === 0}
        />
        {closedCount > 0 && <p className="sp-muted sp-small">모집이 끝난 지원 {closedCount}개는 목록에서 뺐어요.</p>}
      </section>

      <ExtraQuestions plan={plan} extraInfo={extraInfo} onChange={update} />

      <ResultGroup
        id="eligible"
        title="확정된 지원제도"
        empty="아직 확정된 지원이 없어요. 확인 필요 지원을 살펴보고 '지원제도 확정'을 눌러 주세요."
      >
        {renderCards(groups.eligible)}
      </ResultGroup>
      <ResultGroup id="check" title="확인 필요" empty="확인이 필요한 지원이 없어요.">
        {renderCards(groups.check)}
      </ResultGroup>

      {groups.ineligible.length > 0 && (
        <details className="sp-group sp-group--collapsible">
          <summary className="sp-group__title" data-tone="ineligible">
            해당 없음 <span className="sp-group__count">{groups.ineligible.length}개</span>
          </summary>
          <RevealGroup className="sp-group__cards">{renderCards(groups.ineligible)}</RevealGroup>
        </details>
      )}

      <LatestAnnouncements
        today={today}
        groups={groups}
        programsById={programsById}
        announcementPrograms={announcementPrograms}
      />
    </RevealGroup>
  )
}

/**
 * 예상 수령액 요약.
 * 받을 수 있는 지원이 있으면 그 합계, 없으면 '확인 필요'까지 포함한 합계임을 밝혀서 보여 준다.
 */
function EstimateSummary({ estimate, includesCheck }: { estimate: SupportEstimate; includesCheck: boolean }) {
  if (estimate.items.length === 0 && estimate.excludedPrograms.length === 0 && estimate.unreviewedPrograms.length === 0)
    return null
  // 금액은 0에서 올라가며 나타난다 (만 원으로 나누어떨어지면 만 원 단위로 세어 중간 숫자가 어색하지 않게, 2026-12-03)
  const byManwon = estimate.total % 10_000 === 0
  const amount = (
    <CountUp
      value={byManwon ? estimate.total / 10_000 : estimate.total}
      countKey="support.total"
      format={(n) => formatWon(byManwon ? n * 10_000 : n)}
    />
  )
  return (
    <div className="sp-estimate">
      {estimate.items.length > 0 && (
        <p className="sp-estimate__total">
          {includesCheck && <span className="sp-estimate__scope">확인 필요 지원까지 포함하면 </span>}
          {estimate.isMaxBased ? (
            <>
              <strong>최대 {amount}</strong>까지 받을 수 있어요
            </>
          ) : (
            <>
              약 <strong>{amount}</strong>을 받을 수 있어요
            </>
          )}
        </p>
      )}
      {estimate.excludedPrograms.length > 0 && (
        <p className="sp-muted sp-small">
          금액 미확인 제도 {estimate.excludedPrograms.length}개 ({estimate.excludedPrograms.map((p) => p.programName).join(', ')})는
          합계에서 뺐어요.
        </p>
      )}
      {estimate.unreviewedPrograms.length > 0 && (
        <p className="sp-muted sp-small">
          자동 정리된 공고 {estimate.unreviewedPrograms.length}개 ({estimate.unreviewedPrograms.map((p) => p.programName).join(', ')})는
          금액을 아직 검토하지 않아 합계에서 뺐어요.
        </p>
      )}
      {estimate.isMaxBased && <p className="sp-muted sp-small">공고의 최대 금액 기준이라 실제 받는 금액은 더 적을 수 있어요.</p>}
    </div>
  )
}

function ResultGroup({ id, title, empty, children }: { id: string; title: string; empty: string; children: ReactNode[] }) {
  return (
    <section className="sp-group" aria-labelledby={`sp-group-${id}`}>
      <h2 id={`sp-group-${id}`} className="sp-group__title" data-tone={id}>
        {title} <span className="sp-group__count">{children.length}개</span>
      </h2>
      {children.length > 0 ? <RevealGroup className="sp-group__cards">{children}</RevealGroup> : <p className="sp-muted">{empty}</p>}
    </section>
  )
}
