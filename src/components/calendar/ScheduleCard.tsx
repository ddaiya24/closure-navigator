'use client'
import Link from 'next/link'
import { Check, Star } from 'lucide-react'
import { CATEGORIES } from '@/lib/calendar/types'
import type { CalendarSchedule, PersonalSchedule, RoadmapStatus } from '@/lib/calendar/types'
import { dDayLabel } from '@/lib/calendar/dates'
const STATUS_LABELS={todo:'미완료',doing:'진행 중',done:'완료',skipped:'해당 없음'} as const
export interface CardActions {
  onOpen:(row:CalendarSchedule)=>void
  onEdit:(row:PersonalSchedule)=>void
  onDelete:(row:PersonalSchedule)=>void
  onComplete:(id:string,value:boolean)=>void
  onRoadmapStatus?:(id:string,status:RoadmapStatus)=>Promise<void>|void
  onImportant:(id:string,value:boolean)=>void
  roadmapHref?:string
  busy:boolean
}
export function ScheduleCard({row,actions,showDate=false,days,detail=false}:{row:CalendarSchedule;actions:CardActions;showDate?:boolean;days?:number;detail?:boolean}){
  return <article className={`schedule-card ${row.completed?'is-complete':''} ${row.is_important?'is-important':''}`} data-schedule-id={row.id} data-source={row.source}>
    {days!==undefined&&<span className={`dday-badge ${days<0?'overdue':days===0?'due-today':''}`}>{dDayLabel(days)}</span>}
    <div className="card-top completion">
      <input type="checkbox" checked={row.completed} disabled={actions.busy||(row.source==='roadmap'&&!actions.onRoadmapStatus)} aria-label={`${row.title} 완료 여부`} onChange={event=>{if(row.source==='personal')actions.onComplete(row.id,event.target.checked);else void actions.onRoadmapStatus?.(row.id,event.target.checked?'done':'todo')}}/>
      {detail?<h3 className="schedule-title">{row.title}</h3>:<button type="button" className="schedule-title title-button" aria-label={`${row.title} 상세보기`} onClick={()=>actions.onOpen(row)}>{row.title}</button>}
    </div>
    <div className="card-meta"><span className={`badge ${row.category}`}>{CATEGORIES[row.category]}</span>{row.is_important&&<span className="important-badge"><Star size={11} strokeWidth={2} fill="currentColor" aria-hidden="true" style={{display:'inline-block',verticalAlign:'-1px',marginRight:3}}/>중요</span>}{showDate&&<time className="muted" dateTime={row.date}>{row.date}</time>}{row.source==='roadmap'?<><span className="badge admin">로드맵</span><span className="muted">{STATUS_LABELS[row.status]}</span>{row.recommended&&<span className="muted">권장</span>}{row.adjusted&&<span className="muted" title={`보정 전 ${row.originalDate}`}>휴일 조정</span>}</>:row.completed&&<span className="muted">완료</span>}</div>
    {row.description&&<p className="description">{row.description}</p>}
    {row.source==='roadmap'?<>

      <div className="card-actions"><button className="text-button" disabled={actions.busy} onClick={()=>actions.onImportant(row.id,!row.is_important)}><Star size={12} strokeWidth={2} fill={row.is_important?'currentColor':'none'} aria-hidden="true" style={{display:'inline-block',verticalAlign:'-1px',marginRight:3}}/>{row.is_important?'중요 해제':'중요 설정'}</button>{actions.roadmapHref&&<Link className="text-button" href={`${actions.roadmapHref}#rm-item-${row.id}`}>로드맵에서 보기</Link>}</div>
    </>:<div className="card-actions"><button className="text-button" disabled={actions.busy} onClick={()=>actions.onEdit(row)}>수정</button><button className="text-button danger" disabled={actions.busy} onClick={()=>actions.onDelete(row)}>삭제</button></div>}
  </article>
}
export function EmptyState(){return <div className="empty-state"><div className="empty-icon"><Check size={18} strokeWidth={1.5} aria-hidden="true"/></div><strong>등록된 일정이 없어요</strong><p>아래 버튼으로 이 날짜에 일정을 추가할 수 있어요</p></div>}
