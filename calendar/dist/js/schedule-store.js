import { validDate } from './dates.js';
export const STORAGE_KEY = 'closure-support.schedules.v1';
export const CATEGORIES = {admin:'행정·신고',finance:'정산·세무',support:'지원·상담',other:'기타'};
// Replace this adapter with HTTP calls without changing the public service interface.
export function createLocalAdapter(storage) {
  return {
    async read() {
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) return [];
      let rows;
      try { rows = JSON.parse(raw); } catch { throw new Error('저장된 일정 데이터를 읽을 수 없습니다. 브라우저 저장소를 확인해주세요.'); }
      if (!Array.isArray(rows) || rows.some(row => !row || typeof row.id !== 'string' || !validDate(row.date) || typeof row.title !== 'string' || typeof row.completed !== 'boolean' || !CATEGORIES[row.category] || typeof row.description !== 'string' || (row.is_important !== undefined && typeof row.is_important !== 'boolean'))) throw new Error('저장된 일정 형식이 올바르지 않습니다.');
      return rows.map(row => ({...row, is_important: row.is_important ?? false}));
    },
    async write(rows) { storage.setItem(STORAGE_KEY,JSON.stringify(rows)); }
  };
}
export function createScheduleService(adapter, notify = () => {}) {
  let queue = Promise.resolve();
  const mutate = action => {
    const operation = queue.then(async () => { const rows = await adapter.read(); const result = action(rows); await adapter.write(rows); notify(); return result; });
    queue = operation.catch(()=>{}); return operation;
  };
  function fields(input) {
    if (typeof input.title !== 'string' || !input.title.trim() || input.title.trim().length > 100) throw new Error('제목은 1~100자로 입력해주세요.');
    if (!validDate(input.date)) throw new Error('올바른 날짜를 선택해주세요.');
    if (!CATEGORIES[input.category]) throw new Error('일정 종류를 선택해주세요.');
    if (typeof input.description !== 'string' || input.description.length > 2000 || typeof input.completed !== 'boolean' || typeof input.is_important !== 'boolean') throw new Error('일정 입력 내용을 확인해주세요.');
    return {title:input.title.trim(),date:input.date,description:input.description,category:input.category,completed:input.completed,is_important:input.is_important};
  }
  return {
    async list({from,to} = {}) { return (await adapter.read()).filter(s=>(!from || s.date>=from)&&(!to || s.date<to)).sort((a,b)=>a.date.localeCompare(b.date)||a.createdAt.localeCompare(b.createdAt)); },
    create(input) { return mutate(rows=>{const now=new Date().toISOString();const row={...fields({description:'',completed:false,is_important:false,category:'other',...input}),id:crypto.randomUUID(),createdAt:now,updatedAt:now};rows.push(row);return row;}); },
    update(id,patch) { return mutate(rows=>{const index=rows.findIndex(s=>s.id===id);if(index<0)throw new Error('일정이 삭제되었거나 존재하지 않습니다.');const row={...rows[index],...fields({...rows[index],...patch}),updatedAt:new Date().toISOString()};rows[index]=row;return row;}); },
    remove(id) { return mutate(rows=>{const index=rows.findIndex(s=>s.id===id);if(index<0)throw new Error('일정이 이미 삭제되었습니다.');rows.splice(index,1);}); }
  };
}
const listeners = new Set();
function emit(){listeners.forEach(fn=>fn());}
export const schedules = typeof window === 'undefined' ? null : createScheduleService(createLocalAdapter(window.localStorage),emit);
export function subscribe(fn) { listeners.add(fn); return ()=>listeners.delete(fn); }
if(typeof window !== 'undefined') window.addEventListener('storage',event=>{if(event.storageArea===window.localStorage && (event.key===STORAGE_KEY || event.key===null))emit();});
