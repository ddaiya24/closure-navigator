import { schedules, subscribe } from './schedule-store.js';
import { feedback, openEditor, scheduleCard, emptyState } from './ui.js';
let revision=0;
async function render(){const current=++revision;try{const rows=await schedules.list();if(current!==revision)return;document.querySelector('#count').textContent=`총 ${rows.length}개`;document.querySelector('#all-list').replaceChildren(...(rows.length?rows.map(s=>scheduleCard(s,true)):[emptyState()]));}catch(error){feedback(error.message,true);}}
document.querySelector('#add').onclick=()=>openEditor();subscribe(render);render();
