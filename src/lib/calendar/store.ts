import { CATEGORIES } from './types'
import type { PersonalSchedule, ScheduleInput, ScheduleRepository } from './types'
import { validDate } from './dates'
export const STORAGE_KEY='closure-support.schedules.v1'
export const PREFERENCES_KEY='closure-support.calendar-preferences.v1'
type StorageLike=Pick<Storage,'getItem'|'setItem'>
const listeners=new Set<()=>void>()
function notify(){for(const fn of listeners)fn()}
export function subscribeSchedules(fn:()=>void):()=>void {
  listeners.add(fn)
  const changed=(event:StorageEvent)=>{if(event.key===null || event.key===STORAGE_KEY || event.key===PREFERENCES_KEY)fn()}
  if(typeof window!=='undefined')window.addEventListener('storage',changed)
  return ()=>{listeners.delete(fn);if(typeof window!=='undefined')window.removeEventListener('storage',changed)}
}
function fields(input:ScheduleInput):ScheduleInput {
  if(typeof input.title!=='string'||!input.title.trim()||input.title.trim().length>100)throw new Error('제목은 1~100자로 입력해주세요.')
  if(!validDate(input.date))throw new Error('올바른 날짜를 선택해주세요.')
  if(!Object.hasOwn(CATEGORIES,input.category)||typeof input.description!=='string'||input.description.length>2000||typeof input.completed!=='boolean'||typeof input.is_important!=='boolean')throw new Error('일정 입력 내용을 확인해주세요.')
  return {title:input.title.trim(),date:input.date,description:input.description,category:input.category,completed:input.completed,is_important:input.is_important}
}
export function createLocalRepository(storage?:StorageLike):ScheduleRepository {
  const get=()=>storage??window.localStorage
  return {
    async read(){
      const raw=get().getItem(STORAGE_KEY);if(!raw)return []
      const parsed:unknown=JSON.parse(raw)
      if(!Array.isArray(parsed))throw new Error('저장된 일정 형식이 올바르지 않습니다.')
      return parsed.map((value:unknown)=>{
        if(!value||typeof value!=='object')throw new Error('저장된 일정 형식이 올바르지 않습니다.')
        const row=value as PersonalSchedule
        if(typeof row.id!=='string'||typeof row.createdAt!=='string'||typeof row.updatedAt!=='string')throw new Error('저장된 일정 형식이 올바르지 않습니다.')
        return {...row,...fields({...row,is_important:row.is_important??false})}
      })
    },
    async write(rows){get().setItem(STORAGE_KEY,JSON.stringify(rows))},
  }
}
export function createScheduleService(repository:ScheduleRepository,onChange=notify){
  let queue:Promise<unknown>=Promise.resolve()
  function mutate<T>(action:(rows:PersonalSchedule[])=>T):Promise<T>{
    const task=queue.then(async()=>{const rows=await repository.read();const result=action(rows);await repository.write(rows);onChange();return result})
    queue=task.catch(()=>{});return task
  }
  return {
    async list({from,to}:{from?:string;to?:string}={}){return (await repository.read()).filter(row=>(!from||row.date>=from)&&(!to||row.date<to)).sort((a,b)=>a.date.localeCompare(b.date)||a.createdAt.localeCompare(b.createdAt))},
    create(input:Pick<ScheduleInput,'title'|'date'>&Partial<ScheduleInput>){return mutate(rows=>{
      const stamp=new Date().toISOString();const row={...fields({description:'',category:'other',completed:false,is_important:false,...input}),id:crypto.randomUUID(),createdAt:stamp,updatedAt:stamp};rows.push(row);return row
    })},
    update(id:string,patch:Partial<ScheduleInput>){return mutate(rows=>{const index=rows.findIndex(row=>row.id===id);if(index<0)throw new Error('일정이 삭제되었거나 존재하지 않습니다.');const row={...rows[index],...fields({...rows[index],...patch}),updatedAt:new Date().toISOString()};rows[index]=row;return row})},
    remove(id:string){return mutate(rows=>{const index=rows.findIndex(row=>row.id===id);if(index<0)throw new Error('일정이 이미 삭제되었습니다.');rows.splice(index,1)})},
  }
}
// Browser storage is accessed on method calls only, never at module import / SSR time.
export const schedules=createScheduleService(createLocalRepository())
export function getImportantPreferences(storage?:StorageLike):Record<string,boolean>{
  const raw=(storage??window.localStorage).getItem(PREFERENCES_KEY);if(!raw)return {}
  const data:unknown=JSON.parse(raw);if(!data||typeof data!=='object'||Array.isArray(data))throw new Error('중요 일정 설정을 읽을 수 없습니다.')
  return Object.fromEntries(Object.entries(data).filter((entry):entry is [string,boolean]=>typeof entry[1]==='boolean'))
}
/** Imported schedule preferences contain only original IDs and booleans, never copied dates/titles/status. */
export function setRoadmapImportant(id:string,value:boolean,storage?:StorageLike){
  const target=storage??window.localStorage
  const preferences=getImportantPreferences(target);preferences[id]=value
  target.setItem(PREFERENCES_KEY,JSON.stringify(preferences));notify()
}
