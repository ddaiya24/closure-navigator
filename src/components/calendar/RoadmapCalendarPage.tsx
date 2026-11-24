'use client'
// Team-only bridge: place beside CalendarPage after the team merges its own base.
// Imports and shared/roadmap code are READ ONLY; no alternate deadline/status implementation.
import { useMemo } from 'react'
import { CalendarPage } from '@/components/calendar'
import { useDiagnosis } from '@/components/shared/hooks/useDiagnosis'
import { useRoadmapView } from '@/components/roadmap/hooks/useRoadmapView'
import { useRoadmapProgress } from '@/components/roadmap/hooks/useRoadmapProgress'
import { getItemStatus } from '@/lib/roadmap/logic/progress'
import { checkDependencies } from '@/lib/roadmap/logic/dependencies'
import { roadmapSchedules } from '@/lib/calendar/roadmap'
import type { RoadmapStatus } from '@/lib/calendar/types'
import type { Diagnosis } from '@/lib/shared/diagnosis'
import type { RoadmapItem } from '@/lib/roadmap/data/types'
import type { RelatedLinks } from '@/lib/roadmap/logic/relatedLinks'
import { ROUTES } from '@/lib/shared/routes'

interface Props {
  /** Pass the SAME extraItems/relatedLinks as RoadmapPage, if the host supplies any. */
  extraItems?:readonly RoadmapItem[]
  relatedLinks?:RelatedLinks
}
export function RoadmapCalendarPage(props:Props={}){
  const {diagnosis}=useDiagnosis()
  return diagnosis?<DiagnosedCalendar diagnosis={diagnosis} {...props}/>:<CalendarPage roadmapHref={ROUTES.roadmap} notice="진단을 등록하면 현재 진단에 해당하는 로드맵 마감 일정이 자동으로 표시됩니다."/>
}
function DiagnosedCalendar({diagnosis,extraItems,relatedLinks}:Props&{diagnosis:Diagnosis}){
  const {progress,setStatus}=useRoadmapProgress()
  const view=useRoadmapView(diagnosis,progress,extraItems,relatedLinks)
  const rows=useMemo(()=>roadmapSchedules(view,progress,id=>getItemStatus(progress,id)),[view.items,view.deadlines,progress])
  function changeStatus(id:string,status:RoadmapStatus){
    // Reject stale/removed items instead of creating orphaned shared progress records.
    const item=view.items.find(entry=>entry.id===id)
    if(!item)throw new Error('현재 진단에서 표시되는 로드맵 항목이 아닙니다.')
    if(status==='done'){
      const check=checkDependencies(id,progress,view.items)
      if(!check.ok&&!window.confirm(`${check.message??'먼저 끝내야 할 항목이 남아 있습니다.'}\n그래도 완료 처리할까요?`))return
    }
    setStatus(item.id,status)
  }
  return <CalendarPage roadmapSchedules={rows} onRoadmapStatusChange={changeStatus} roadmapHref={ROUTES.roadmap}/>
}
