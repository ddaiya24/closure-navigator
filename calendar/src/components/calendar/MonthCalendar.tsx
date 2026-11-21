import { CATEGORIES } from '@/lib/calendar/types'
import type { CalendarSchedule } from '@/lib/calendar/types'
import { monthCells } from '@/lib/calendar/dates'
interface Props{month:string;selected:string;today:string;rows:CalendarSchedule[];onMonth:(delta:number)=>void;onToday:()=>void;onDate:(date:string)=>void}
export function MonthCalendar({month,selected,today,rows,onMonth,onToday,onDate}:Props){
  const [year,number]=month.split('-')
  return <section className="panel calendar-panel" aria-label="월간 캘린더">
    <div className="calendar-toolbar"><div className="month-controls"><h2 aria-live="polite">{year}년 {Number(number)}월</h2><button className="icon" aria-label="이전 달" onClick={()=>onMonth(-1)}>‹</button><button className="icon" aria-label="다음 달" onClick={()=>onMonth(1)}>›</button></div><button className="secondary" onClick={onToday}>오늘</button></div>
    <div className="legend">{Object.entries(CATEGORIES).map(([key,label])=><span className={`legend-item ${key}`} key={key}>{label}</span>)}</div>
    <div className="weekdays" aria-hidden="true">{['일','월','화','수','목','금','토'].map(day=><span key={day}>{day}</span>)}</div>
    <div className="calendar-grid">{monthCells(month).map(date=>{
      const items=rows.filter(row=>row.date===date)
      return <button key={date} type="button" className={`day-cell ${!date.startsWith(month)?'outside':''} ${date===selected?'selected':''} ${date===today?'today':''}`} aria-label={`${date}, 일정 ${items.length}개`} aria-pressed={date===selected} onClick={()=>onDate(date)}>
        <span className="day-number">{Number(date.slice(-2))}</span>
        {items.slice(0,2).map(row=><span key={`${row.source}:${row.id}`} className={`event-chip ${row.category} ${row.completed?'done':''}`}>{row.is_important?'★ ':''}{row.completed?'✓ ':''}{row.title}</span>)}
        {items.length>2&&<span className="more">+{items.length-2}개 더 보기</span>}
      </button>
    })}</div>
  </section>
}
