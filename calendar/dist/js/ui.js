import { schedules, CATEGORIES } from './schedule-store.js';
import { koreaToday } from './dates.js';
export function el(tag,className,text){const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=text;return node;}
let timer;
export function feedback(message,error=false){const node=document.querySelector('#feedback');node.textContent=message;node.className=error?'visible error':'visible';clearTimeout(timer);timer=setTimeout(()=>node.className='',error?10000:3500);}
export async function run(action){try{await action();}catch(error){feedback(error.message || '저장하지 못했습니다. 다시 시도해주세요.',true);}}
export function openEditor(date=koreaToday(),schedule=null){
 const dialog=el('dialog','editor');
 dialog.innerHTML=`<form><div class="dialog-heading"><h2></h2><button type="button" class="icon close" aria-label="닫기">×</button></div><label>일정 제목<input name="title" required maxlength="100" placeholder="어떤 일정을 준비하시나요?"></label><div class="form-row"><label>날짜<input type="date" name="date" required min="0001-01-01" max="9999-12-31"></label><label>종류<select name="category"></select></label></div><label>상세 내용<textarea name="description" rows="4" maxlength="2000" placeholder="준비할 내용이나 메모를 남겨주세요"></textarea></label><label class="check-label important-label"><input name="is_important" type="checkbox"> ★ 중요 일정</label><label class="check-label"><input name="completed" type="checkbox"> 완료한 일정</label><p class="form-error" role="alert"></p><div class="form-actions"><button type="button" class="secondary close">취소</button><button type="submit" class="primary">저장하기</button></div></form>`;
 const form=dialog.querySelector('form');dialog.querySelector('h2').textContent=schedule?'일정 수정':'새 일정 등록';
 for(const [value,label]of Object.entries(CATEGORIES)){const option=el('option','',label);option.value=value;form.elements.category.append(option);}
 form.elements.title.value=schedule?.title||'';form.elements.date.value=schedule?.date||date;form.elements.category.value=schedule?.category||'admin';form.elements.description.value=schedule?.description||'';form.elements.completed.checked=schedule?.completed||false;form.elements.is_important.checked=schedule?.is_important||false;
 dialog.querySelectorAll('.close').forEach(button=>button.onclick=()=>dialog.close());dialog.addEventListener('close',()=>dialog.remove());
 form.onsubmit=async event=>{event.preventDefault();const submit=form.querySelector('[type=submit]');submit.disabled=true;try{const input={title:form.elements.title.value,date:form.elements.date.value,category:form.elements.category.value,description:form.elements.description.value,completed:form.elements.completed.checked,is_important:form.elements.is_important.checked};await(schedule?schedules.update(schedule.id,input):schedules.create(input));dialog.close();feedback('일정을 저장했습니다.');}catch(error){dialog.querySelector('.form-error').textContent=error.message;}finally{submit.disabled=false;}};
 document.body.append(dialog);dialog.showModal();
}
export function scheduleCard(schedule,showDate=false){
 const card=el('article',`schedule-card ${schedule.completed?'is-complete':''} ${schedule.is_important?'is-important':''}`);
 const top=el('div','card-top');const label=el('label','completion');const checkbox=el('input');checkbox.type='checkbox';checkbox.checked=schedule.completed;checkbox.setAttribute('aria-label',`${schedule.title} 완료 여부`);checkbox.onchange=()=>run(async()=>{checkbox.disabled=true;try{await schedules.update(schedule.id,{completed:checkbox.checked});}catch(error){checkbox.checked=schedule.completed;throw error;}finally{checkbox.disabled=false;}});label.append(checkbox,el('span','schedule-title',schedule.title));top.append(label);card.append(top);
 const meta=el('div','card-meta');meta.append(el('span',`badge ${schedule.category}`,CATEGORIES[schedule.category]));if(schedule.is_important)meta.append(el('span','important-badge','★ 중요'));if(showDate)meta.append(el('span','muted',schedule.date));if(schedule.completed)meta.append(el('span','muted','완료'));card.append(meta);
 if(schedule.description)card.append(el('p','description',schedule.description));
 const actions=el('div','card-actions');const edit=el('button','text-button','수정');edit.onclick=()=>openEditor(schedule.date,schedule);const remove=el('button','text-button danger','삭제');remove.onclick=()=>{if(confirm(`“${schedule.title}” 일정을 삭제할까요?`))run(async()=>{await schedules.remove(schedule.id);feedback('일정을 삭제했습니다.');});};actions.append(edit,remove);card.append(actions);return card;
}
export function emptyState(){const node=el('div','empty-state');node.append(el('div','empty-icon','✓'),el('strong','','등록된 일정이 없어요'),el('p','','새 일정을 추가해 다음 걸음을 준비하세요.'));return node;}
