'use client'

import { RotateCcw } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { PageHero } from '@/components/shared/PageHero'
import { useDiagnosis } from '@/components/shared/hooks/useDiagnosis'
import { clearDiagnosis, createMockDiagnosis, saveDiagnosis, type Diagnosis } from '@/lib/shared/diagnosis'
import { clearRoadmapProgress } from '@/lib/roadmap/store/progressStore'
import { DependencyWarningModal } from './DependencyWarningModal'
import { DiagnosisForm } from './DiagnosisForm'
import { ItemDetailPanel } from './ItemDetailPanel'
import { OverdueListModal } from './OverdueListModal'
import { RoadmapSummary } from './RoadmapSummary'
import { ScheduleChangeNotice } from './ScheduleChangeNotice'
import { ItemFilterBar } from './ItemFilterBar'
import { ScrollTopButton } from './ScrollTopButton'
import { StageSection } from './StageSection'
import { useHydrated } from './hooks/useHydrated'
import { useRoadmapInteractions } from './hooks/useRoadmapInteractions'
import { useRoadmapProgress } from './hooks/useRoadmapProgress'
import { useRoadmapView } from './hooks/useRoadmapView'
import { useScheduleChangeNotice } from './hooks/useScheduleChangeNotice'
import { useStageView } from './hooks/useStageView'
import type { RoadmapItem } from '@/lib/roadmap/data/types'
import type { RelatedLinks } from '@/lib/roadmap/logic/relatedLinks'
import { getCheckedItems, getItemStatus } from '@/lib/roadmap/logic/progress'
import { findNearestDeadline, isStageComplete } from '@/lib/roadmap/logic/stageView'
import { countOverdueByLevel } from '@/lib/roadmap/logic/stats'
import './styles/roadmap.css'

/** 개발 서버에서만 예시 진단 불러오기 버튼을 보여준다 */
const loadMock = process.env.NODE_ENV === 'development' ? () => saveDiagnosis(createMockDiagnosis()) : undefined

export interface RoadmapPageProps {
  /**
   * 다른 기능 화면으로 이동하는 함수 (다른 기능 페이지가 합쳐지면 연결한다).
   * 예: 'use client' 컴포넌트에서 <RoadmapPage onNavigate={(path) => router.push(path)} /> (router = useRouter())
   * 없으면 이동 버튼을 눌렀을 때 '아직 연결되지 않은 기능이에요' 안내를 보여준다.
   */
  onNavigate?: (path: string) => void
  /**
   * 다른 기능(예: 지원제도 매칭)이 로드맵에 끼워 넣는 항목.
   * 기본 항목과 똑같이 진단 조건·단계 순서·의존 관계 검사를 받는다. ID가 겹치면 기본 항목이 우선한다.
   * 렌더링마다 새 배열을 만들지 말고 모듈 상수나 useMemo로 넘긴다.
   */
  extraItems?: readonly RoadmapItem[]
  /**
   * 다른 기능이 항목 상세에 덧붙이는 링크 (항목 ID → 링크 목록). 예: 기본 항목에 지원제도 상세 링크.
   * url이 '/'로 시작하면 같은 탭에서 연다. 렌더링마다 새 객체를 만들지 말고 useMemo로 넘긴다.
   */
  relatedLinks?: RelatedLinks
}

export function RoadmapPage({ onNavigate, extraItems, relatedLinks }: RoadmapPageProps = {}) {
  const hydrated = useHydrated()
  const { diagnosis, update } = useDiagnosis()
  const [editing, setEditing] = useState(false)
  const showForm = hydrated && (!diagnosis || editing)

  // 주소에 ?edit=diagnosis가 있으면 진단 정보 수정 양식으로 바로 연다 (대시보드의 '진단 정보 수정', 2026-11-30)
  // 진단 정보가 없으면 어차피 양식이 먼저 나오므로 따로 할 일이 없다
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('edit') !== 'diagnosis') return
    // 브라우저 주소는 화면을 이어받은 뒤에만 읽을 수 있어 effect에서 한 번 맞춘다
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEditing(true)
  }, [])

  // 재무·세금 화면의 '데이터 초기화'와 같은 방식: 확인 후 이 브라우저에 저장된 진단 정보와 로드맵 진행 상황을 지운다.
  // 진단 정보는 지원제도 매칭·캘린더도 같이 쓰므로 확인 문구에 함께 적는다. 지우면 진단 양식이 다시 나온다.
  const handleReset = () => {
    const ok = window.confirm(
      '브라우저에 저장된 진단 정보와 로드맵 진행 상황(완료 표시·준비물 체크)을 모두 삭제할까요?\n' +
        '지원제도 매칭 결과와 캘린더의 로드맵 일정도 함께 비워져요.',
    )
    if (!ok) return
    clearRoadmapProgress()
    clearDiagnosis()
    setEditing(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <main className="rm-page">
      <PageHero
        feature="roadmap"
        eyebrow="폐업 로드맵"
        title="나의 폐업 로드맵"
        lead="폐업 예정일을 기준으로 해야 할 일과 마감일을 순서대로 안내해요"
        actions={
          diagnosis &&
          !editing && (
            <>
              <button type="button" className="hero-button hero-button--ghost" onClick={() => setEditing(true)}>
                진단 정보 수정
              </button>
              <button type="button" className="hero-button hero-button--ghost" onClick={handleReset}>
                <RotateCcw size={16} strokeWidth={1.75} aria-hidden="true" />
                데이터 초기화
              </button>
            </>
          )
        }
      />
      <div className="rm-container">
        {!hydrated && (
          <p className="rm-muted" role="status">
            저장된 정보를 불러오는 중이에요…
          </p>
        )}

        {hydrated && !diagnosis && loadMock && (
          <p className="rm-dev">
            <button type="button" className="rm-small-button" onClick={loadMock}>
              mockDiagnosis 불러오기
            </button>
            <span className="rm-tag">개발용</span>
          </p>
        )}

        {showForm && (
          <DiagnosisForm
            key={editing ? 'edit' : 'new'}
            initial={diagnosis}
            onSaved={() => setEditing(false)}
            onCancel={diagnosis ? () => setEditing(false) : undefined}
          />
        )}

        {/* 수정 중에도 로드맵을 숨겨 둔 채 유지한다: 폐업일 변경 알림이 이전 값을 기억해야 하기 때문 */}
        {diagnosis && (
          <div className="rm-roadmap" hidden={editing}>
            <Roadmap
              diagnosis={diagnosis}
              extraItems={extraItems}
              relatedLinks={relatedLinks}
              onNavigate={onNavigate}
              onChangeClosureDate={(closureDate) => update({ closureDate })}
            />
          </div>
        )}
        <p className="rm-footnote">
          마감일은 법령과 공휴일 기준으로 계산한 안내예요. 최종 기한은 홈택스·관할 기관에서 확인해 주세요.
        </p>
      </div>
    </main>
  )
}

interface RoadmapProps {
  diagnosis: Diagnosis
  /** 폐업 예정일 변경 (updateDiagnosis로만 저장) */
  onChangeClosureDate: (date: string) => void
  onNavigate?: (path: string) => void
  extraItems?: readonly RoadmapItem[]
  relatedLinks?: RelatedLinks
}

function Roadmap({ diagnosis, onChangeClosureDate, onNavigate, extraItems, relatedLinks }: RoadmapProps) {
  const { progress, setStatus, toggleCheck } = useRoadmapProgress()
  const view = useRoadmapView(diagnosis, progress, extraItems, relatedLinks)
  const ui = useRoadmapInteractions(view.items, progress, setStatus)
  const notice = useScheduleChangeNotice(diagnosis, view.groups, progress, view.overdueIds)
  const stages = new Map(view.groups.map((group) => [group.stage.id as string, group.stage]))
  const filterIds = useMemo(
    () => ({ week: view.dueSoonIds, urgent: view.urgentIds, overdue: view.overdueRequiredIds, late: view.lateIds }),
    [view.dueSoonIds, view.urgentIds, view.overdueRequiredIds, view.lateIds],
  )
  const stageView = useStageView(view.groups, view.items, progress, filterIds)
  // 필터 중: 맞는 단계만 펼쳐서 맞는 항목만 / 아니면 모든 단계를 접기 규칙대로
  const shown = stageView.filtered ?? view.groups.map((group) => ({ group, items: group.items }))

  const openItem = ui.openItemId ? view.items.find((item) => item.id === ui.openItemId) : undefined

  return (
    <>
      {notice.ids.length > 0 && (
        <ScheduleChangeNotice count={notice.ids.length} onShow={ui.showOverdueList} onDismiss={notice.dismiss} />
      )}
      <RoadmapSummary
        closureDate={diagnosis.closureDate}
        overall={view.overall}
        thisWeek={view.thisWeek}
        nextWeek={view.nextWeek}
        urgentCount={view.urgent.length}
        overdueCounts={countOverdueByLevel(view.overdue)}
        today={view.today}
        onChangeClosureDate={onChangeClosureDate}
        activeFilter={stageView.filter}
        onFilter={stageView.showFilter}
        onOpenItem={ui.openItem}
      />
      <ItemFilterBar value={stageView.filter} counts={stageView.counts} onChange={stageView.setFilter} />
      {shown.length === 0 && (
        <p className="rm-card rm-filter-empty" role="status">
          해당하는 할 일이 없어요
        </p>
      )}
      {shown.map(({ group, items }) => (
        <StageSection
          key={group.stage.id}
          stage={group.stage}
          items={items}
          open={stageView.filtered ? true : stageView.isOpen(group.stage.id)}
          complete={isStageComplete(group.items, progress)}
          nearest={findNearestDeadline(group.items, progress, view.deadlines)}
          onToggle={stageView.filtered ? undefined : () => stageView.toggle(group.stage.id)}
          rate={view.stageProgress.get(group.stage.id)}
          progress={progress}
          deadlines={view.deadlines}
          overdueIds={view.overdueIds}
          dueSoonIds={view.dueSoonIds}
          today={view.today}
          onOpenItem={ui.openItem}
          onChangeStatus={ui.requestStatus}
        />
      ))}

      {openItem && (
        <ItemDetailPanel
          key={openItem.id}
          item={openItem}
          stage={view.groups.find((group) => group.stage.id === openItem.stageId)?.stage}
          deadline={view.deadlines.get(openItem.id)}
          status={getItemStatus(progress, openItem.id)}
          overdue={view.overdueIds.has(openItem.id)}
          today={view.today}
          checked={getCheckedItems(progress, openItem.id)}
          prerequisites={(openItem.dependsOn ?? []).flatMap((id) => {
            const prereq = view.items.find((item) => item.id === id)
            return prereq ? [{ item: prereq, status: getItemStatus(progress, id) }] : []
          })}
          onChangeStatus={(status) => ui.requestStatus(openItem, status)}
          onToggleCheck={(text) => toggleCheck(openItem.id, text)}
          onOpenItem={ui.openItem}
          onNavigate={onNavigate}
          onClose={ui.closeItem}
        />
      )}

      {ui.overdueListOpen && notice.ids.length > 0 && (
        <OverdueListModal
          entries={view.overdue.filter((entry) => notice.ids.includes(entry.item.id))}
          stages={stages}
          today={view.today}
          onOpenItem={ui.openItem}
          onClose={ui.closeOverdueList}
        />
      )}

      {ui.pendingDone?.check.message && (
        <DependencyWarningModal
          item={ui.pendingDone.item}
          message={ui.pendingDone.check.message}
          blockers={ui.pendingDone.check.blockers}
          onShowBlocker={ui.showBlocker}
          onConfirm={ui.confirmDone}
          onClose={ui.cancelDone}
        />
      )}

      <ScrollTopButton />
    </>
  )
}
