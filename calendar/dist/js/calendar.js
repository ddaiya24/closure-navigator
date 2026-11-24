import { schedules, subscribe, CATEGORIES } from './schedule-store.js';
import { dateKey, monthCells, koreaToday, importantDeadlines, dDayLabel } from './dates.js';
import { el, feedback, openEditor, scheduleCard, emptyState } from './ui.js';
let selected=koreaToday();let cursor=new Date(`${selected}T12:00:00`);let revision=0;let renderedToday=selected;
const $=selector=>document.querySelector(selector);
for(const [key,label] of Object.entries(CATEGORIES))$('#legend').append(el('span',`legend-item ${key}`,label));
async function render(){
 const current=++revision;
 try{
 const rows=await schedules.list();if(current!==revision)return;renderedToday=koreaToday();
 const year=cursor.getFullYear(),month=cursor.getMonth();const prefix=`${year}-${String(month+1).padStart(2,'0')}`;
 $('#month-title').textContent=`${year}년 ${month+1}월`;
 const monthly=rows.filter(s=>s.date.startsWith(prefix));
 const stats=$('#stats');stats.replaceChildren();for(const [label,value] of [['이번 달 일정',monthly.length],['완료한 일정',monthly.filter(s=>s.completed).length],['남은 일정',monthly.filter(s=>!s.completed).length]]){const block=el('div','stat');block.append(el('span','',label),el('strong','',`${value}`),el('small','','건'));stats.append(block);}
 const grid=$('#calendar');grid.replaceChildren();
 const byDate=new Map();for(const row of rows){if(!byDate.has(row.date))byDate.set(row.date,[]);byDate.get(row.date).push(row);}
 for(const date of monthCells(year,month)){
 const key=dateKey(date),items=byDate.get(key)||[];
 const cell=el('button',`day-cell ${date.getMonth()!==month?'outside':''} ${key===selected?'selected':''} ${key===koreaToday()?'today':''}`);cell.type='button';cell.setAttribute('aria-label',`${key}, 일정 ${items.length}개`);cell.setAttribute('aria-pressed',String(key===selected));cell.append(el('span','day-number',String(date.getDate())));
 for(const item of items.slice(0,2))cell.append(el('span',`event-chip ${item.category} ${item.completed?'done':''}`,`${item.is_important?'★ ':''}${item.completed?'✓ ':''}${item.title}`));
 if(items.length>2)cell.append(el('span','more',`+${items.length-2}개 더 보기`));
 cell.onclick=()=>{selected=key;if(date.getMonth()!==month)cursor=new Date(date.getFullYear(),date.getMonth(),1);render();openEditor(key);};grid.append(cell);
 }
 const picked=new Date(`${selected}T12:00:00`);$('#day-title').textContent=picked.toLocaleDateString('ko-KR',{month:'long',day:'numeric',weekday:'long'});
 const dayRows=byDate.get(selected)||[];$('#day-subtitle').textContent=`일정 ${dayRows.length}개 · 완료 ${dayRows.filter(s=>s.completed).length}개`;
 const list=$('#day-list');list.replaceChildren(...(dayRows.length?dayRows.map(s=>scheduleCard(s)):[emptyState()]));
 const deadlines=importantDeadlines(rows);
 $('#deadlines-count').textContent=`총 ${deadlines.length}개`;
 $('#deadlines-list').replaceChildren(...(deadlines.length?deadlines.map(item=>{
   const card=scheduleCard(item,true);
   const badge=el('span',`dday-badge ${item.days<0?'overdue':item.days===0?'due-today':''}`,dDayLabel(item.days));
   card.prepend(badge);
   return card;
 }):[el('p','deadline-empty','중요 일정이 없어요. 일정을 등록하거나 수정할 때 ★ 중요 일정을 체크해주세요.')]));
 }catch(error){feedback(error.message,true);}
}
$('#prev').onclick=()=>{cursor=new Date(cursor.getFullYear(),cursor.getMonth()-1,1);render();};$('#next').onclick=()=>{cursor=new Date(cursor.getFullYear(),cursor.getMonth()+1,1);render();};$('#today').onclick=()=>{selected=koreaToday();cursor=new Date(`${selected}T12:00:00`);render();};$('#add').onclick=$('#add-day').onclick=()=>openEditor(selected);subscribe(render);render();

// Refresh D-day after Korea midnight, including when a sleeping tab becomes visible.
function refreshToday(){if(koreaToday()!==renderedToday)render();}
setInterval(refreshToday,30000);
window.addEventListener('focus',refreshToday);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshToday();});
