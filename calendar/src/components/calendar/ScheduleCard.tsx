'use client'
import Link from 'next/link'
import { CATEGORIES } from '@/lib/calendar/types'
import type { CalendarSchedule, PersonalSchedule, RoadmapStatus } from '@/lib/calendar/types'
import { dDayLabel } from '@/lib/calendar/dates'
const STATUS_LABELS={todo:'미완료',doing:'진행 중',done:'완료',skipped:'해당 없음'} as const
export interface CardActions {
  onEdit:(row:PersonalSchedule)=>void
  onDelete:(row:PersonalSchedule)=>void
  onComplete:(id:string,value:boolean)=>void
  onRoadmapStatus?:(id:string,status:RoadmapStatus)=>Promise<void>|void
  onImportant:(id:string,value:boolean)=>void
  roadmapHref?:string
  busy:boolean
}
export function ScheduleCard({row,actions,showDate=false,days}:{row:CalendarSchedule;actions:CardActions;showDate?:boolean;days?:number}){
  return <article className={`schedule-card ${row.completed?'is-complete':''} ${row.is_important?'is-important':''}`} data-schedule-id={row.id} data-source={row.source}>
    {days!==undefined&&<span className={`dday-badge ${days<0?'overdue':days===0?'due-today':''}`}>{dDayLabel(days)}</span>}
    <div className="card-top">{row.source==='personal'?<label className="completion"><input type="checkbox" checked={row.completed} disabled={actions.busy} aria-label={`${row.title} 완료 여부`} onChange={event=>actions.onComplete(row.id,event.target.checked)}/><span className="schedule-title">{row.title}</span></label>:<strong className="schedule-title">{row.title}</strong>}</div>
    <div className="card-meta"><span className={`badge ${row.category}`}>{CATEGORIES[row.category]}</span>{row.is_important&&<span className="important-badge">★ 중요</span>}{showDate&&<time className="muted" dateTime={row.date}>{row.date}</time>}{row.source==='roadmap'?<><span className="badge admin">로드맵</span><span className="muted">{STATUS_LABELS[row.status]}</span>{row.recommended&&<span className="muted">권장</span>}{row.adjusted&&<span className="muted" title={`보정 전 ${row.originalDate}`}>휴일 조정</span>}</>:row.completed&&<span className="muted">완료</span>}</div>
    {row.description&&<p className="description">{row.description}</p>}
    {row.source==='roadmap'?<>
      <div className="roadmap-status"><label>진행 상태 <select aria-label={`${row.title} 진행 상태`} value={row.status} disabled={actions.busy||!actions.onRoadmapStatus} onChange={event=>{void actions.onRoadmapStatus?.(row.id,event.target.value as RoadmapStatus)}}>{Object.entries(STATUS_LABELS).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label></div>
      <div className="card-actions"><button className="text-button" disabled={actions.busy} onClick={()=>actions.onImportant(row.id,!row.is_important)}>{row.is_important?'★ 중요 해제':'☆ 중요 설정'}</button>{actions.roadmapHref&&<Link className="text-button" href={`${actions.roadmapHref}#rm-item-${row.id}`}>로드맵에서 보기</Link>}</div>
    </>:<div className="card-actions"><button className="text-button" disabled={actions.busy} onClick={()=>actions.onEdit(row)}>수정</button><button className="text-button danger" disabled={actions.busy} onClick={()=>actions.onDelete(row)}>삭제</button></div>}
  </article>
}
export function EmptyState(){return <div className="empty-state"><div className="empty-icon">✓</div><strong>등록된 일정이 없어요</strong><p>새 일정을 추가해 다음 걸음을 준비하세요.</p></div>}
