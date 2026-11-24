import test from 'node:test';
import assert from 'node:assert/strict';
import {createLocalAdapter,createScheduleService,STORAGE_KEY} from '../dist/js/schedule-store.js';
import {validDate,monthCells,dateKey} from '../dist/js/dates.js';
function memory(){const map=new Map();return {getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value)};}
test('shared storage preserves CRUD and completion across service instances',async()=>{
 const storage=memory();let notifications=0;const first=createScheduleService(createLocalAdapter(storage),()=>notifications++);const second=createScheduleService(createLocalAdapter(storage));
 const item=await first.create({title:'상담',date:'2026-11-03',category:'support'});
 assert.equal((await second.list())[0].id,item.id);
 await second.update(item.id,{completed:true,date:'2026-12-01',description:'서류 준비'});
 assert.equal((await first.list({from:'2026-11-01',to:'2026-12-01'})).length,0);
 const restored=createScheduleService(createLocalAdapter(storage));assert.equal((await restored.list())[0].completed,true);
 await first.remove(item.id);assert.deepEqual(await second.list(),[]);assert.equal(notifications,2);
});
test('invalid input and malformed storage do not overwrite data',async()=>{
 const storage=memory();const service=createScheduleService(createLocalAdapter(storage));
 await assert.rejects(service.create({title:' ',date:'2026-11-03'}));
 await assert.rejects(service.create({title:'신고',date:'2026-02-30'}));
 storage.setItem(STORAGE_KEY,'broken');await assert.rejects(service.create({title:'신고',date:'2026-11-03'}));assert.equal(storage.getItem(STORAGE_KEY),'broken');
});
test('queued same-page mutations retain all records and enforce missing IDs',async()=>{
 const service=createScheduleService(createLocalAdapter(memory()));await Promise.all(Array.from({length:10},(_,i)=>service.create({title:`일정 ${i}`,date:'2026-11-03'})));assert.equal((await service.list()).length,10);await assert.rejects(service.update('missing',{completed:true}));await assert.rejects(service.remove('missing'));
});
test('calendar handles leap days and year boundaries using local dates',()=>{
 assert.equal(validDate('2024-02-29'),true);assert.equal(validDate('2026-02-29'),false);assert.equal(validDate('2026-13-01'),false);assert.equal(validDate('0000-01-01'),false);
 const cells=monthCells(2026,10);assert.equal(cells.length,42);assert.equal(dateKey(cells[0]),'2026-11-01');assert.equal(dateKey(cells.at(-1)),'2026-12-12');assert.equal(dateKey(monthCells(2027,0)[0]),'2026-12-27');
});

test('legacy schedules get a false default without deleting or rewriting stored data',async()=>{
 const storage=memory();const legacy=[{id:'legacy',title:'기존 일정',date:'2026-11-05',description:'유지',category:'admin',completed:false,createdAt:'2026-11-01T00:00:00Z',updatedAt:'2026-11-01T00:00:00Z'}];
 const original=JSON.stringify(legacy);storage.setItem(STORAGE_KEY,original);
 const service=createScheduleService(createLocalAdapter(storage));assert.equal((await service.list())[0].is_important,false);assert.equal(storage.getItem(STORAGE_KEY),original);
 await service.update('legacy',{is_important:true});assert.equal((await service.list())[0].is_important,true);
 const restored=createScheduleService(createLocalAdapter(storage));assert.equal((await restored.list())[0].description,'유지');assert.equal((await restored.list())[0].is_important,true);
 await restored.update('legacy',{is_important:false});assert.equal((await service.list())[0].is_important,false);
 await assert.rejects(service.update('legacy',{is_important:'true'}));
});
test('important schedules remain shared across pages and update D-day membership',async()=>{
 const {importantDeadlines}=await import('../dist/js/dates.js');
 const storage=memory();const calendar=createScheduleService(createLocalAdapter(storage));const roadmap=createScheduleService(createLocalAdapter(storage));
 const item=await roadmap.create({title:'중요',date:'2026-11-08',is_important:true});assert.equal(importantDeadlines(await calendar.list(),'2026-11-05')[0].days,3);
 await calendar.update(item.id,{completed:true});assert.equal(importantDeadlines(await roadmap.list(),'2026-11-05').length,0);
 await roadmap.update(item.id,{completed:false,date:'2026-11-04'});assert.equal(importantDeadlines(await calendar.list(),'2026-11-05')[0].days,-1);
 await roadmap.remove(item.id);assert.equal(importantDeadlines(await calendar.list(),'2026-11-05').length,0);
});
test('Korea midnight and D-day calculations are independent of device time zone',async()=>{
 const {koreaToday,daysUntil,dDayLabel,importantDeadlines}=await import('../dist/js/dates.js');
 assert.equal(koreaToday(new Date('2026-11-04T14:59:59Z')),'2026-11-04');assert.equal(koreaToday(new Date('2026-11-04T15:00:00Z')),'2026-11-05');
 assert.equal(daysUntil('2027-01-01','2026-12-31'),1);assert.equal(daysUntil('2024-03-01','2024-02-28'),2);
 assert.equal(daysUntil('2026-03-09','2026-03-07'),2);assert.equal(daysUntil('2026-11-05','2026-11-05'),0);
 assert.equal(dDayLabel(0),'D-day');assert.equal(dDayLabel(10),'D-10');assert.equal(dDayLabel(-2),'D+2');
 const rows=[10,-2,0,3,-1].map(days=>({title:String(days),date:`2026-11-${String(5+days).padStart(2,'0')}`,is_important:true,completed:false}));
 assert.deepEqual(importantDeadlines(rows,'2026-11-05').map(row=>row.days),[0,-1,-2,3,10]);
});
