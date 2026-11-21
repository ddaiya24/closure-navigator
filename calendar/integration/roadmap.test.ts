import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe,it,expect } from 'vitest'
import { useRoadmapView } from '@/components/roadmap/hooks/useRoadmapView'
import { createMockDiagnosis } from '@/lib/shared/diagnosis'
import type { Diagnosis } from '@/lib/shared/diagnosis'
import { getItemStatus, setItemStatus } from '@/lib/roadmap/logic/progress'
import type { RoadmapProgress } from '@/lib/roadmap/logic/progress'
import { roadmapSchedules } from '@/lib/calendar/roadmap'
function actualView(diagnosis:Diagnosis,progress:RoadmapProgress={}){
  let captured:ReturnType<typeof useRoadmapView>|undefined
  function Probe(){captured=useRoadmapView(diagnosis,progress);return null}
  renderToString(createElement(Probe));return captured!
}
describe('actual roadmap hook integration (read-only team snapshot)',()=>{
  it('projects exactly the visible dated items with the actual adjusted deadlines',()=>{
    const view=actualView(createMockDiagnosis('2026-09-25'));const rows=roadmapSchedules(view,{})
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.map(row=>row.id)).toEqual(view.items.filter(item=>view.deadlines.has(item.id)).map(item=>item.id))
    for(const row of rows)expect(row.date).toBe(view.deadlines.get(row.id)!.deadline.date)
    expect(rows.some(row=>row.adjusted)).toBe(true)
  })
  it('excludes diagnosis-hidden and undated items',()=>{
    const diagnosis={...createMockDiagnosis('2026-09-25'),isLeased:false,leaseEndDate:undefined,employeeCount:0,hasEmployees:false,taxType:'exempt' as const}
    const rows=roadmapSchedules(actualView(diagnosis),{})
    expect(rows.find(row=>row.id==='tax.vat-final')).toBeUndefined()
    expect(rows.find(row=>row.id==='tax.exempt-report')).toBeUndefined()
    expect(rows.find(row=>row.id==='demolition.landlord-check')).toBeUndefined()
    expect(rows.some(row=>row.id.startsWith('staff.'))).toBe(false)
  })
  it('reads shared original-ID progress and follows diagnosis date changes',()=>{
    const diagnosis=createMockDiagnosis('2026-09-25')
    const progress=setItemStatus({},'report.business-closure','done','2026-11-19')
    const view=actualView(diagnosis,progress)
    const rows=roadmapSchedules(view,progress,id=>getItemStatus(progress,id))
    expect(rows.find(row=>row.id==='report.business-closure')?.completed).toBe(true)
    const next=actualView({...diagnosis,closureDate:'2027-01-15'},progress)
    const updated=roadmapSchedules(next,progress,id=>getItemStatus(progress,id))
    expect(updated.find(row=>row.id==='report.business-closure')?.date).toBe(next.deadlines.get('report.business-closure')!.deadline.date)
    expect(updated.find(row=>row.id==='report.business-closure')?.date).not.toBe(rows.find(row=>row.id==='report.business-closure')?.date)
  })
})
