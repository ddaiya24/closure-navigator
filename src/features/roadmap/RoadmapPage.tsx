import { createMockDiagnosis, saveDiagnosis, useDiagnosis, type Diagnosis } from '../../shared/diagnosis'
import { DiagnosisMissing } from './components/DiagnosisMissing'
import { RoadmapSummary } from './components/RoadmapSummary'
import { StageSection } from './components/StageSection'
import type { RoadmapItem } from './data/types'
import { useRoadmapProgress } from './hooks/useRoadmapProgress'
import { useRoadmapView } from './hooks/useRoadmapView'
import { checkDependencies } from './logic/dependencies'
import type { ItemStatus } from './logic/progress'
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
  const { progress, setStatus } = useRoadmapProgress()
  const view = useRoadmapView(diagnosis, progress)

  /** 완료로 바꿀 때 선행 항목이 남아 있으면 경고하고, 사용자가 확인하면 그대로 완료 처리한다 */
  const changeStatus = (item: RoadmapItem, status: ItemStatus) => {
    if (status === 'done') {
      const check = checkDependencies(item.id, progress, view.items)
      if (!check.ok && !window.confirm(`${check.message}\n\n그래도 완료로 표시할까요?`)) return
    }
    setStatus(item.id, status)
  }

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
          onChangeStatus={changeStatus}
        />
      ))}
    </>
  )
}
