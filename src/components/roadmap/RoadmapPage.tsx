'use client'

import { useEffect, useMemo, useState } from 'react'
import { useDiagnosis } from '@/components/shared/hooks/useDiagnosis'
import { clearDiagnosis, type Diagnosis } from '@/lib/shared/diagnosis'
import { clearRoadmapProgress } from '@/lib/roadmap/store/progressStore'
import { DependencyWarningModal } from './DependencyWarningModal'
import { DiagnosisForm } from './DiagnosisForm'
import { ClosureDateEditor } from './ClosureDateEditor'
import { ItemDetailPanel } from './ItemDetailPanel'
import { NextActionCard } from './NextActionCard'
import { OverdueListModal } from './OverdueListModal'
import { RoadmapHeader } from './RoadmapHeader'
import { RoadmapTimeline } from './RoadmapTimeline'
import { ScheduleChangeNotice } from './ScheduleChangeNotice'
import { ScrollTopButton } from './ScrollTopButton'
import { StageCard } from './StageCard'
import { StageNav } from './StageNav'
import { useHydrated } from './hooks/useHydrated'
import { useRoadmapInteractions } from './hooks/useRoadmapInteractions'
import { useRoadmapProgress } from './hooks/useRoadmapProgress'
import { useRoadmapView } from './hooks/useRoadmapView'
import { useScheduleChangeNotice } from './hooks/useScheduleChangeNotice'
import { useStageView } from './hooks/useStageView'
import type { RoadmapItem } from '@/lib/roadmap/data/types'
import type { RelatedLinks } from '@/lib/roadmap/logic/relatedLinks'
import { getCheckedItems, getItemStatus } from '@/lib/roadmap/logic/progress'
import { findNextItem, isStageComplete } from '@/lib/roadmap/logic/stageView'
import { buildTimeline } from '@/lib/roadmap/logic/timeline'
import { RevealGroup, useExitPresence } from '@/components/shared/motion'
import './styles/roadmap.css'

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
      <div className="rm-container">
        {/* 진단 정보가 있고 수정 중이 아니면 Roadmap이 머리글(예정일·진행률·버튼 포함)을 그린다 */}
        {(!diagnosis || editing) && (
          <RoadmapHeader
            lead={
              editing
                ? '진단 정보를 고치면 할 일과 마감일이 다시 계산돼요'
                : '폐업 예정일을 기준으로 해야 할 일과 마감일을 순서대로 안내해요'
            }
          />
        )}

        {!hydrated && (
          <p className="rm-muted" role="status">
            저장된 정보를 불러오는 중이에요…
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
              onEditDiagnosis={() => setEditing(true)}
              onReset={handleReset}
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
  onEditDiagnosis: () => void
  onReset: () => void
  onNavigate?: (path: string) => void
  extraItems?: readonly RoadmapItem[]
  relatedLinks?: RelatedLinks
}

const STAGE_PANEL_ID = 'rm-stage-panel'

/**
 * 진단 정보가 있을 때의 로드맵 (2026-11-30 디자인 개편, roadmap design.html):
 * 머리글(예정일·완료 수·원형 진행률) → 주요 일정 타임라인 → 왼쪽 단계 목록 | 오른쪽 '다음 할 일' + 고른 단계의 할 일
 */
function Roadmap({ diagnosis, onChangeClosureDate, onEditDiagnosis, onReset, onNavigate, extraItems, relatedLinks }: RoadmapProps) {
  const { progress, setStatus, toggleCheck } = useRoadmapProgress()
  const view = useRoadmapView(diagnosis, progress, extraItems, relatedLinks)
  const ui = useRoadmapInteractions(view.items, progress, setStatus)
  const notice = useScheduleChangeNotice(diagnosis, view.groups, progress, view.overdueIds)
  const stages = new Map(view.groups.map((group) => [group.stage.id as string, group.stage]))
  const stageView = useStageView(view.groups, view.items, progress, view.dueSoonIds)

  const timeline = useMemo(
    () => buildTimeline(view.items, view.deadlines, progress, diagnosis.closureDate, view.today),
    [view.items, view.deadlines, progress, diagnosis.closureDate, view.today],
  )
  const next = findNextItem(view.groups, progress, view.deadlines)
  const navEntries = view.groups.map((group) => ({
    stage: group.stage,
    rate: view.stageProgress.get(group.stage.id),
    complete: isStageComplete(group.items, progress),
  }))
  const selected = stageView.selected

  const openItem = ui.openItemId ? view.items.find((item) => item.id === ui.openItemId) : undefined
  // 모달·상세 패널이 닫힐 때 0.2초 닫힘 효과를 보이도록 잠깐 마지막 내용을 남긴다 (2026-12-03)
  const itemPresence = useExitPresence(openItem, { key: (item) => item.id })
  const shownItem = itemPresence.value
  const overduePresence = useExitPresence(ui.overdueListOpen && notice.ids.length > 0)
  const pendingPresence = useExitPresence(ui.pendingDone?.check.message ? ui.pendingDone : null)

  // [시작하기]: 미완료면 진행 중으로 바꾸고(완료가 아니라 순서 경고 없음) 상세 패널을 연다
  const startNext = () => {
    if (!next) return
    if (getItemStatus(progress, next.item.id) === 'todo') ui.requestStatus(next.item, 'doing')
    ui.openItem(next.item.id)
  }

  return (
    <>
      <RoadmapHeader
        lead={
          <>
            <ClosureDateEditor closureDate={diagnosis.closureDate} onChange={onChangeClosureDate} />
            <span className="rm-header__sep" aria-hidden="true">
              ·
            </span>
            <span>
              할 일 {view.overall.total}개 중 {view.overall.done}개 완료
            </span>
          </>
        }
        percent={view.overall.percent}
        onEditDiagnosis={onEditDiagnosis}
        onReset={onReset}
      />
      {notice.ids.length > 0 && (
        <ScheduleChangeNotice count={notice.ids.length} onShow={ui.showOverdueList} onDismiss={notice.dismiss} />
      )}

      <RevealGroup className="contents">
      <RoadmapTimeline points={timeline} today={view.today} onOpenItem={ui.openItem} />

      <div className="rm-layout">
        <StageNav
          entries={navEntries}
          selectedId={selected?.stage.id ?? null}
          currentId={stageView.currentStageId}
          panelId={STAGE_PANEL_ID}
          onSelect={stageView.selectStage}
        />
        <div className="rm-layout__main">
          <NextActionCard
            next={next}
            stage={next ? stages.get(next.item.stageId) : undefined}
            status={next ? getItemStatus(progress, next.item.id) : 'todo'}
            onStart={startNext}
          />
          {selected && (
            <StageCard
              key={selected.stage.id}
              id={STAGE_PANEL_ID}
              stage={selected.stage}
              rate={view.stageProgress.get(selected.stage.id)}
              complete={isStageComplete(selected.items, progress)}
              items={stageView.visibleItems}
              filter={stageView.filter}
              counts={stageView.counts}
              progress={progress}
              deadlines={view.deadlines}
              overdueIds={view.overdueIds}
              dueSoonIds={view.dueSoonIds}
              today={view.today}
              onFilter={stageView.setFilter}
              onOpenItem={ui.openItem}
              onChangeStatus={ui.requestStatus}
            />
          )}
        </div>
      </div>
      </RevealGroup>

      {shownItem && (
        <ItemDetailPanel
          key={shownItem.id}
          exiting={itemPresence.exiting}
          item={shownItem}
          stage={view.groups.find((group) => group.stage.id === shownItem.stageId)?.stage}
          deadline={view.deadlines.get(shownItem.id)}
          status={getItemStatus(progress, shownItem.id)}
          overdue={view.overdueIds.has(shownItem.id)}
          today={view.today}
          checked={getCheckedItems(progress, shownItem.id)}
          prerequisites={(shownItem.dependsOn ?? []).flatMap((id) => {
            const prereq = view.items.find((item) => item.id === id)
            return prereq ? [{ item: prereq, status: getItemStatus(progress, id) }] : []
          })}
          onChangeStatus={(status) => ui.requestStatus(shownItem, status)}
          onToggleCheck={(text) => toggleCheck(shownItem.id, text)}
          onOpenItem={ui.openItem}
          onNavigate={onNavigate}
          onClose={ui.closeItem}
        />
      )}

      {overduePresence.value && (
        <OverdueListModal
          exiting={overduePresence.exiting}
          entries={view.overdue.filter((entry) => notice.ids.includes(entry.item.id))}
          stages={stages}
          today={view.today}
          onOpenItem={ui.openItem}
          onClose={ui.closeOverdueList}
        />
      )}

      {pendingPresence.value?.check.message && (
        <DependencyWarningModal
          exiting={pendingPresence.exiting}
          item={pendingPresence.value.item}
          message={pendingPresence.value.check.message}
          blockers={pendingPresence.value.check.blockers}
          onShowBlocker={ui.showBlocker}
          onConfirm={ui.confirmDone}
          onClose={ui.cancelDone}
        />
      )}

      <ScrollTopButton />
    </>
  )
}
