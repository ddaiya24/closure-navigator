'use client'
import {useId,useState} from 'react'
import { Check, ChevronLeft, ChevronRight, Star } from 'lucide-react'
import { CATEGORIES } from '@/lib/calendar/types'
import type { CalendarSchedule } from '@/lib/calendar/types'
import { monthCells } from '@/lib/calendar/dates'
interface Props{month:string;selected:string;today:string;rows:CalendarSchedule[];onMonth:(delta:number)=>void;onToday:()=>void;onDate:(date:string)=>void;onOpen:(row:CalendarSchedule)=>void}
function EventButton({row,onOpen}:{row:CalendarSchedule;onOpen:(row:CalendarSchedule)=>void}){
 const id=useId();const [hover,setHover]=useState<{left:number;top:number}|null>(null)
 function show(node:HTMLButtonElement){const rect=node.getBoundingClientRect();setHover({left:Math.max(8,Math.min(rect.left,window.innerWidth-268)),top:Math.max(8,Math.min(rect.bottom+8,window.innerHeight-180))})}
 return <button type="button" className={`event-chip ${row.category} ${row.completed?'done':''}`} aria-label={`${row.title} 상세보기`} aria-describedby={hover?id:undefined} onClick={()=>{setHover(null);onOpen(row)}} onMouseEnter={event=>show(event.currentTarget)} onMouseLeave={()=>setHover(null)} onFocus={event=>show(event.currentTarget)} onBlur={()=>setHover(null)} onKeyDown={event=>{if(event.key==='Escape')setHover(null)}}>
  {row.is_important&&<Star size={10} strokeWidth={2} fill="currentColor" aria-label="중요" style={{display:'inline-block',verticalAlign:'-1px',marginRight:3}}/>}{row.completed&&<Check size={10} strokeWidth={2.5} aria-label="완료" style={{display:'inline-block',verticalAlign:'-1px',marginRight:3}}/>}{row.title}
  {hover&&<span id={id} role="tooltip" className="event-hover" style={hover}><strong>{row.title}</strong><span>{row.date} · {CATEGORIES[row.category]}{row.is_important?' · 중요':''}{row.completed?' · 완료':''}</span><span>{row.description||'상세 내용 없음'}</span></span>}
 </button>
}
export function MonthCalendar({month,selected,today,rows,onMonth,onToday,onDate,onOpen}:Props){
 const [year,number]=month.split('-')
 return <section className="panel calendar-panel" aria-label="월간 캘린더">
  <div className="calendar-toolbar"><div className="month-controls"><h2 aria-live="polite">{year}년 {Number(number)}월</h2><button className="icon" aria-label="이전 달" onClick={()=>onMonth(-1)}><ChevronLeft size={16} strokeWidth={1.5} aria-hidden="true"/></button><button className="icon" aria-label="다음 달" onClick={()=>onMonth(1)}><ChevronRight size={16} strokeWidth={1.5} aria-hidden="true"/></button></div><button className="secondary" onClick={onToday}>오늘</button></div>
  <div className="legend">{Object.entries(CATEGORIES).map(([key,label])=><span className={`legend-item ${key}`} key={key}>{label}</span>)}</div>
  <div className="weekdays" aria-hidden="true">{['일','월','화','수','목','금','토'].map(day=><span key={day}>{day}</span>)}</div>
  <div className="calendar-grid">{monthCells(month).map(date=>{
   const items=rows.filter(row=>row.date===date)
   return <div key={date} role="group" className={`day-cell ${!date.startsWith(month)?'outside':''} ${date===selected?'selected':''} ${date===today?'today':''}`} aria-label={`${date}, 일정 ${items.length}개`}>
    <button type="button" className="day-hit-area" aria-label={`${date} 일정 목록`} aria-pressed={date===selected} onClick={()=>onDate(date)}/>
    <span className="day-number" aria-hidden="true">{Number(date.slice(-2))}</span>
    {items.slice(0,2).map(row=><EventButton key={`${row.source}:${row.id}`} row={row} onOpen={onOpen}/>)}
    {items.length>2&&<button type="button" className="more" aria-label={`${date} 일정 ${items.length}개 모두 보기`} onClick={()=>onDate(date)}>+{items.length-2}개 더 보기</button>}
   </div>
  })}</div>
 </section>
}
