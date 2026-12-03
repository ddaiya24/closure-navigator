'use client'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { PageHero } from '@/components/shared/PageHero'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { daysUntil, displayDate, shiftMonth } from '@/lib/calendar/dates'
import { schedules, setRoadmapImportant } from '@/lib/calendar/store'
import type { CalendarSchedule, PersonalSchedule, RoadmapSchedule, RoadmapStatus, ScheduleInput } from '@/lib/calendar/types'
import { useKoreaToday, useSchedules } from './hooks/useSchedules'
import { MonthCalendar } from './MonthCalendar'
import { EmptyState, ScheduleCard } from './ScheduleCard'
import { RevealGroup, useExitPresence } from '@/components/shared/motion'
import type { CardActions } from './ScheduleCard'
import {CalendarDialog} from './CalendarDialog'
import { ScheduleEditor } from './ScheduleEditor'
import styles from './Calendar.module.css'
const EMPTY:RoadmapSchedule[]=[]
export interface CalendarPageProps {
  roadmapSchedules?:RoadmapSchedule[]
  onRoadmapStatusChange?:(id:string,status:RoadmapStatus)=>Promise<void>|void
  roadmapHref?:string
  notice?:ReactNode
  mode?:'calendar'|'integration-test'
}
export function CalendarPage({roadmapSchedules=EMPTY,onRoadmapStatusChange,roadmapHref,notice,mode='calendar'}:CalendarPageProps){
  const personal=useSchedules();const today=useKoreaToday()
  const [selected,setSelected]=useState('');const [month,setMonth]=useState('')
  const [dateList,setDateList]=useState<string|null>(null)
  const [detailKey,setDetailKey]=useState<{id:string;source:CalendarSchedule['source']}|null>(null)
  const [editor,setEditor]=useState<{date:string;schedule?:PersonalSchedule}|null>(null)
  const [message,setMessage]=useState('');const [failure,setFailure]=useState('');const [busy,setBusy]=useState(false)
  useEffect(()=>{if(today){setSelected(value=>value||today);setMonth(value=>value||today.slice(0,7))}},[today])
  useEffect(()=>{if(message){const timer=setTimeout(()=>setMessage(''),3500);return ()=>clearTimeout(timer)}},[message])
  const rows:CalendarSchedule[]=[...personal.rows.map(row=>({...row,source:'personal' as const})),...roadmapSchedules.map(row=>({...row,is_important:personal.preferences[row.id]??false}))].sort((a,b)=>a.date.localeCompare(b.date)||a.title.localeCompare(b.title,'ko'))
  const detailRow=detailKey?rows.find(row=>row.id===detailKey.id&&row.source===detailKey.source):undefined
  // 대화상자가 닫힐 때 0.2초 닫힘 효과를 보이도록 잠깐 마지막 내용을 남긴다 (2026-12-03)
  // 날짜 목록 창과 일정 상세 창은 하나로 다룬다: 서로 바뀔 때는 바로 교체, 닫힐 때만 효과
  const dialogState:({kind:'detail';row:CalendarSchedule}|{kind:'list';date:string}|null)=detailRow?{kind:'detail',row:detailRow}:dateList?{kind:'list',date:dateList}:null
  const dialogShown=useExitPresence(dialogState,{key:state=>state.kind==='detail'?`detail:${state.row.source}:${state.row.id}`:`list:${state.date}`});const editorShown=useExitPresence(editor)
  const listShown={value:dialogShown.value?.kind==='list'?dialogShown.value.date:null,exiting:dialogShown.exiting};const detailShown={value:dialogShown.value?.kind==='detail'?dialogShown.value.row:null,exiting:dialogShown.exiting}
  useEffect(()=>{if(detailKey&&!detailRow)setDetailKey(null)},[detailKey,detailRow])
  function openDetail(row:CalendarSchedule){setDetailKey({id:row.id,source:row.source})}
  function closeDialogs(){setDetailKey(null);setDateList(null)}
  function addSchedule(date:string){closeDialogs();setEditor({date})}
  const monthly=rows.filter(row=>row.date.startsWith(month));const day=rows.filter(row=>row.date===selected)
  const important=(today?rows:[]).filter(row=>row.is_important&&!row.completed&&!(row.source==='roadmap'&&row.status==='skipped')).map(row=>({row,days:daysUntil(row.date,today)})).sort((a,b)=>Math.abs(a.days)-Math.abs(b.days)||b.days-a.days)
  async function run(action:()=>Promise<unknown>|unknown){setBusy(true);setFailure('');try{await action()}catch(cause){setFailure(cause instanceof Error?cause.message:'처리하지 못했습니다.')}finally{setBusy(false)}}
  const actions:CardActions={busy,onOpen:openDetail,onEdit:row=>{closeDialogs();setEditor({date:row.date,schedule:row})},onDelete:row=>{if(window.confirm(`“${row.title}” 일정을 삭제할까요?`))void run(async()=>{await schedules.remove(row.id);setMessage('일정을 삭제했습니다.')})},onComplete:(id,value)=>{void run(()=>schedules.update(id,{completed:value}))},onImportant:(id,value)=>{void run(()=>setRoadmapImportant(id,value))},roadmapHref,onRoadmapStatus:onRoadmapStatusChange?(id,status)=>run(()=>onRoadmapStatusChange(id,status)):undefined}
  async function save(input:ScheduleInput){if(editor?.schedule)await schedules.update(editor.schedule.id,input);else await schedules.create(input);setMessage('일정을 저장했습니다.')}
  const card=(row:CalendarSchedule,showDate=false)=><ScheduleCard key={`${row.source}:${row.id}`} row={row} actions={actions} showDate={showDate}/>
  return <>
    {/* 머리 띠 (Stitch 디자인, 2026-11-25). 앱 공통 글꼴은 layout.tsx가 불러온다 */}
    <PageHero feature="calendar" eyebrow="마감 캘린더" title={mode==='calendar'?'일정 캘린더':'일정 연동 테스트'} lead={mode==='calendar'?'로드맵 마감일과 직접 등록한 일정을 한 달력에서 확인해요':'다른 페이지에서도 같은 일정 서비스를 사용합니다.'}
      actions={<button className="hero-button" id="add" disabled={!personal.ready||!selected} onClick={()=>addSchedule(selected)}><Plus size={16} strokeWidth={2} aria-hidden="true"/>일정 추가</button>}/>
    <div className={styles.root}>
    {/* 앱 이름·메뉴는 공통 메뉴(AppNav)가 그린다 (2026-11-25 디자인 통일). 연동 테스트 화면은 주소로 연다: /calendar/integration-test */}
    <main>
    {notice&&<div className="notice">{notice}</div>}
    {(personal.error||failure)&&<p role="alert" className="form-error">{failure||personal.error}</p>}
    {!personal.ready||!month||!today?<p role="status">저장된 일정을 불러오는 중이에요…</p>:mode==='integration-test'?<><div className="notice">이 페이지와 캘린더가 같은 데이터를 사용합니다. <Link href="/calendar" target="_blank">캘린더를 새 탭에서 열기</Link></div><section className="panel all-panel"><div className="list-heading"><h2>전체 일정</h2><span className="muted">총 {rows.length}개</span></div><div id="all-list">{rows.length?rows.map(row=>card(row,true)):<EmptyState/>}</div></section></>:<RevealGroup className="contents">
      <div className="stats">{[['이번 달 일정',monthly.length],['완료한 일정',monthly.filter(row=>row.completed).length],['남은 일정',monthly.filter(row=>!row.completed&&!(row.source==='roadmap'&&row.status==='skipped')).length]].map(([label,value])=><div className="stat" key={label}><span>{label}</span><strong>{value}</strong><small>건</small></div>)}</div>
      <div className="workspace"><MonthCalendar month={month} selected={selected} today={today} rows={rows} onMonth={delta=>setMonth(shiftMonth(month,delta))} onToday={()=>{setSelected(today);setMonth(today.slice(0,7))}} onOpen={openDetail} onDate={date=>{setSelected(date);setMonth(date.slice(0,7));setDetailKey(null);setDateList(date)}}/>
        <aside className="panel day-panel"><h2 key={`title:${selected}`} className="motion-fade-in">{displayDate(selected)}</h2><p className="muted">일정 {day.length}개 · 완료 {day.filter(row=>row.completed).length}개</p><div id="day-list" key={`list:${selected}`} className="motion-fade-in">{day.length?day.map(row=>card(row)):<EmptyState/>}</div><button className="secondary full" onClick={()=>addSchedule(selected)}><Plus size={14} strokeWidth={2} aria-hidden="true" style={{display:'inline-block',verticalAlign:'-2px',marginRight:4}}/>이 날짜에 일정 추가</button><div className="tip">끝낸 일정은 체크하면 완료로 바뀌어요</div></aside>
      </div>
      <section className="panel deadlines-panel" aria-labelledby="deadlines-title"><div className="list-heading"><div><h2 id="deadlines-title">중요 일정 D-day</h2></div><span className="muted">총 {important.length}개</span></div><p className="muted">한국 시간 기준 · 오늘과 가까운 순서 · 완료·해당 없음 제외</p><div id="deadlines-list" aria-live="polite">{important.length?important.map(({row,days})=><ScheduleCard key={`${row.source}:${row.id}`} row={row} actions={actions} showDate days={days}/>):<p className="deadline-empty">중요 일정이 없어요. 일정을 등록하거나 수정할 때 '중요 일정'을 체크해 주세요.</p>}</div></section>
    </RevealGroup>}
    <p className="storage-note">직접 등록한 일정은 이 브라우저에 저장됩니다 · 로드맵 일정은 원본에서 바로 표시합니다</p></main>
    {message&&<div id="feedback" className="visible" role="status">{message}</div>}
    {listShown.value&&<CalendarDialog key={`list:${listShown.value}`} exiting={listShown.exiting} title={`${displayDate(listShown.value)} 일정`} onClose={closeDialogs}>
      <div className="date-dialog-list">{rows.filter(row=>row.date===listShown.value).length?rows.filter(row=>row.date===listShown.value).map(row=>card(row,true)):<EmptyState/>}</div>
      <button type="button" className="secondary full" onClick={()=>addSchedule(listShown.value as string)}><Plus size={14} strokeWidth={2} aria-hidden="true" style={{display:'inline-block',verticalAlign:'-2px',marginRight:4}}/>이 날짜에 일정 추가</button>
    </CalendarDialog>}
    {detailShown.value&&<CalendarDialog key={`detail:${detailShown.value.source}:${detailShown.value.id}`} exiting={detailShown.exiting} title="일정 상세" onClose={()=>setDetailKey(null)}>
      <ScheduleCard row={detailShown.value} actions={actions} showDate detail/>
    </CalendarDialog>}
    {editorShown.value&&<ScheduleEditor date={editorShown.value.date} schedule={editorShown.value.schedule} exiting={editorShown.exiting} onSave={save} onClose={()=>setEditor(null)}/>}
  </div>
  </>
}
