import { describe,it,expect } from 'vitest'
import { roadmapSchedules } from '../roadmap'
import type { RoadmapViewInput } from '../roadmap'
import { daysUntil,dDayLabel,koreaToday,monthCells } from '../dates'
import { createLocalRepository,createScheduleService,STORAGE_KEY,PREFERENCES_KEY,setRoadmapImportant } from '../store'
function storage(){const values=new Map<string,string>();return {getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value)},values}}
const view:RoadmapViewInput={items:[{id:'tax.vat-final',title:'부가세',summary:'신고',stageId:'tax'},{id:'after.no-date',title:'날짜 없음',summary:'',stageId:'after'}],deadlines:new Map([['tax.vat-final',{deadline:{date:'2026-12-28',originalDate:'2026-12-25',adjusted:true},daysLeft:5}],['hidden.item',{deadline:{date:'2026-12-01',originalDate:'2026-12-01',adjusted:false},daysLeft:1}]])}
describe('roadmap projection',()=>{
  it('uses only visible view items with computed deadlines and preserves original ID and adjusted date',()=>{
    const rows=roadmapSchedules(view,{'tax.vat-final':{status:'doing'}})
    expect(rows).toHaveLength(1);expect(rows[0]).toMatchObject({id:'tax.vat-final',date:'2026-12-28',originalDate:'2026-12-25',adjusted:true,status:'doing',completed:false})
  })
  it('reads done, skipped and default todo separately from the shared progress',()=>{
    expect(roadmapSchedules(view,{'tax.vat-final':{status:'done'}})[0].completed).toBe(true)
    expect(roadmapSchedules(view,{'tax.vat-final':{status:'skipped'}})[0]).toMatchObject({status:'skipped',completed:false})
    expect(roadmapSchedules(view,{})[0].status).toBe('todo')
  })
  it('does not retain items after the diagnosis view changes',()=>{
    expect(roadmapSchedules({items:[],deadlines:view.deadlines},{})).toEqual([])
    expect(roadmapSchedules({...view,deadlines:new Map()},{})).toEqual([])
  })
})
describe('storage compatibility',()=>{
  it('retains legacy records, defaults importance to false, and saves CRUD',async()=>{
    const target=storage();const old={id:'old',title:'옛 일정',date:'2026-11-19',description:'기존 내용',category:'admin',completed:false,createdAt:'2026-01-01Z',updatedAt:'2026-01-01Z'}
    const raw=JSON.stringify([old]);target.setItem(STORAGE_KEY,raw)
    const service=createScheduleService(createLocalRepository(target),()=>{})
    expect((await service.list())[0].is_important).toBe(false);expect(target.getItem(STORAGE_KEY)).toBe(raw)
    await service.update('old',{is_important:true,completed:true});expect((await service.list())[0]).toMatchObject({id:'old',description:'기존 내용',completed:true,is_important:true})
    const added=await service.create({title:'추가',date:'2026-12-01'});await service.remove(added.id);expect(await service.list()).toHaveLength(1)
  })
  it('does not overwrite damaged data or lose concurrent same-tab creations',async()=>{
    const target=storage();const service=createScheduleService(createLocalRepository(target),()=>{})
    target.setItem(STORAGE_KEY,'damaged');await expect(service.create({title:'추가',date:'2026-12-01'})).rejects.toThrow();expect(target.getItem(STORAGE_KEY)).toBe('damaged')
    target.setItem(STORAGE_KEY,'[]');await Promise.all(Array.from({length:5},(_,i)=>service.create({title:String(i),date:'2026-12-01'})));expect(await service.list()).toHaveLength(5)
  })
  it('never stores imported schedules; importance stores IDs and booleans only',()=>{
    const target=storage();roadmapSchedules(view,{'tax.vat-final':{status:'done'}})
    setRoadmapImportant('tax.vat-final',true,target)
    expect(target.getItem(STORAGE_KEY)).toBeNull();expect(JSON.parse(target.getItem(PREFERENCES_KEY)!)).toEqual({'tax.vat-final':true})
  })
})
describe('Korea date-only calendar',()=>{
  it('handles Korea midnight, DST, leap days, year rollover and 42 cells',()=>{
    expect(koreaToday(new Date('2026-11-18T14:59:59Z'))).toBe('2026-11-18');expect(koreaToday(new Date('2026-11-18T15:00:00Z'))).toBe('2026-11-19')
    expect(daysUntil('2027-01-01','2026-12-31')).toBe(1);expect(daysUntil('2024-03-01','2024-02-28')).toBe(2);expect(daysUntil('2026-03-09','2026-03-07')).toBe(2)
    expect([dDayLabel(0),dDayLabel(3),dDayLabel(-2)]).toEqual(['D-day','D-3','D+2']);expect(monthCells('2026-11')).toHaveLength(42)
  })
})
