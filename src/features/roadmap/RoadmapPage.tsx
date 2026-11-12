import { createMockDiagnosis, saveDiagnosis, useDiagnosis, type Diagnosis } from '../../shared/diagnosis'
import { DependencyWarningModal } from './components/DependencyWarningModal'
import { DiagnosisMissing } from './components/DiagnosisMissing'
import { ItemDetailPanel } from './components/ItemDetailPanel'
import { RoadmapSummary } from './components/RoadmapSummary'
import { StageSection } from './components/StageSection'
import { useRoadmapInteractions } from './hooks/useRoadmapInteractions'
import { useRoadmapProgress } from './hooks/useRoadmapProgress'
import { useRoadmapView } from './hooks/useRoadmapView'
import { getCheckedItems, getItemStatus } from './logic/progress'
import './roadmap.css'

/** 개발 서버에서만 예시 진단 불러오기 버튼을 보여준다 */
const loadMock = import.meta.env.DEV ? () => saveDiagnosis(createMockDiagnosis()) : undefined

export function RoadmapPage() {
  const { diagnosis } = useDiagnosis()

  return (
    <main className="rm-page">
      <div className="rm-container">
        <header className="rm-header">
          <h1 className="rm-header__title">폐업 로드맵</h1>
          <p className="rm-header__lead">폐업 예정일을 기준으로 해야 할 일과 마감일을 순서대로 안내해요.</p>
        </header>
        {diagnosis ? <Roadmap diagnosis={diagnosis} /> : <DiagnosisMissing onLoadMock={loadMock} />}
        <p className="rm-footnote">
          마감일은 법령과 공휴일 기준으로 계산한 안내예요. 최종 기한은 홈택스·관할 기관에서 확인해 주세요.
        </p>
      </div>
    </main>
  )
}

function Roadmap({ diagnosis }: { diagnosis: Diagnosis }) {
  const { progress, setStatus, toggleCheck } = useRoadmapProgress()
  const view = useRoadmapView(diagnosis, progress)
  const ui = useRoadmapInteractions(view.items, progress, setStatus)

  const openItem = ui.openItemId ? view.items.find((item) => item.id === ui.openItemId) : undefined

  return (
    <>
      <RoadmapSummary
        closureDate={diagnosis.closureDate}
        overall={view.overall}
        thisWeek={view.thisWeek}
        overdueCount={view.overdue.length}
      />
      {view.groups.map((group) => (
        <StageSection
          key={group.stage.id}
          stage={group.stage}
          items={group.items}
          rate={view.stageProgress.get(group.stage.id)}
          progress={progress}
          deadlines={view.deadlines}
          overdueIds={view.overdueIds}
          dueSoonIds={view.dueSoonIds}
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
          checked={getCheckedItems(progress, openItem.id)}
          prerequisites={(openItem.dependsOn ?? []).flatMap((id) => {
            const prereq = view.items.find((item) => item.id === id)
            return prereq ? [{ item: prereq, status: getItemStatus(progress, id) }] : []
          })}
          onChangeStatus={(status) => ui.requestStatus(openItem, status)}
          onToggleCheck={(text) => toggleCheck(openItem.id, text)}
          onOpenItem={ui.openItem}
          onClose={ui.closeItem}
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
    </>
  )
}
