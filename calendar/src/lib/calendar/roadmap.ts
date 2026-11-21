import { validDate } from './dates'
import type { RoadmapSchedule, RoadmapStatus } from './types'

/** Structural input port, matching useRoadmapView's output without depending on its module in standalone builds. */
export interface RoadmapViewInput {
  items: readonly {id:string;title:string;summary:string;stageId:string;deadlineRule?:{recommended?:boolean}}[]
  deadlines: ReadonlyMap<string,{deadline:{date:string;originalDate:string;adjusted:boolean};daysLeft:number}>
}
export type ProgressInput = Readonly<Record<string,{status:RoadmapStatus}>>

/** No date arithmetic, no I/O, and no schedule persistence here. Only project the current visible view. */
export function roadmapSchedules(view:RoadmapViewInput, progress:ProgressInput, getStatus?:(id:string)=>RoadmapStatus):RoadmapSchedule[] {
  return view.items.flatMap(item=>{
    const result=view.deadlines.get(item.id)?.deadline
    if(!result || !validDate(result.date)) return []
    const status=getStatus?.(item.id) ?? progress[item.id]?.status ?? 'todo'
    return [{id:item.id,source:'roadmap' as const,title:item.title,description:item.summary,
      date:result.date,originalDate:result.originalDate,adjusted:result.adjusted,
      recommended:item.deadlineRule?.recommended ?? false,
      category:item.stageId==='tax'?'finance' as const:'admin' as const,
      status,completed:status==='done',is_important:false}]
  })
}
