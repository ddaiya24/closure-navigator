import {describe,it,expect} from 'vitest'
import {createLocalRepository,decodeDatabase,STORAGE_KEY} from '../local'
import {createCommunityService} from '../service'
const good={id:'p',category:'sale',title:'정상 글',body:'내용',images:['https://example.com/a.jpg'],author:{id:'a',name:'A'},status:'open',createdAt:'2026-11-23T00:00:00Z',updatedAt:'2026-11-23T00:00:00Z'}
const comment={id:'c',postId:'p',body:'정상 댓글',author:{id:'b',name:'B'},createdAt:'2026-11-23T01:00:00Z'}
function memory(raw:string){let value=raw;let writes=0;return {getItem:()=>value,setItem:(_key:string,next:string)=>{value=next;writes++},raw:()=>value,writes:()=>writes}}
describe('damaged local data',()=>{
 it('skips invalid and orphan/duplicate records while preserving valid posts/comments',()=>{
  const result=decodeDatabase(JSON.stringify({posts:[good,{},null,{...good,id:'bad',images:null},{...good,id:'date',createdAt:'bad'},good],comments:[comment,{},null,{...comment,id:'orphan',postId:'missing'},comment]}))
  expect(result.db.posts).toHaveLength(1);expect(result.db.comments).toHaveLength(1);expect(result.skipped).toBe(9)
 })
 it('reads without writing and reports skipped entries',async()=>{
  const raw=JSON.stringify({posts:[{},good],comments:[comment,{}],metadata:'keep'});const storage=memory(raw);const warnings:number[]=[]
  const repo=createLocalRepository(storage,count=>warnings.push(count));expect((await repo.read()).posts[0].id).toBe('p');expect(storage.raw()).toBe(raw);expect(storage.writes()).toBe(0);expect(warnings).toEqual([2])
 })
 it('updates good data without removing skipped raw entries or metadata',async()=>{
  const storage=memory(JSON.stringify({posts:[{},good],comments:[comment,{}],metadata:'keep'}));const service=createCommunityService(createLocalRepository(storage,()=>{}))
  await service.update(good.author,'p',{...good,title:'수정한 글'});const saved=JSON.parse(storage.raw())
  expect(saved.posts[0]).toEqual({});expect(saved.posts[1].title).toBe('수정한 글');expect(saved.comments).toEqual([comment,{}]);expect(saved.metadata).toBe('keep')
  await service.create(good.author,{...good,title:'새 글'});expect((await service.list())).toHaveLength(2)
  await service.remove(good.author,'p');expect(JSON.parse(storage.raw()).comments).toEqual([{}])
 })
 it('does not resurrect skipped duplicates after an explicit deletion',async()=>{
  const storage=memory(JSON.stringify({posts:[good,{...good,title:'중복 ID'}],comments:[comment,{...comment,body:'중복 댓글'}]}))
  const service=createCommunityService(createLocalRepository(storage,()=>{}))
  await service.remove(good.author,'p');expect(await service.list()).toEqual([])
  expect(JSON.parse(storage.raw()).posts).toEqual([]);expect(JSON.parse(storage.raw()).comments).toEqual([])
 })
 it('never resets malformed JSON or invalid collections',async()=>{
  for(const raw of ['broken','null','{"posts":null,"comments":[]}']){
   const storage=memory(raw);const repo=createLocalRepository(storage,()=>{});await expect(repo.read()).rejects.toThrow();await expect(repo.transaction(db=>{db.posts=[]})).rejects.toThrow();expect(storage.raw()).toBe(raw);expect(storage.writes()).toBe(0)
  }
 })
 it('returns empty database for a genuinely empty storage only',()=>{expect(decodeDatabase(null)).toMatchObject({db:{posts:[],comments:[]},skipped:0});expect(STORAGE_KEY).toBe('closure-navigator:community-preview:v1')})
})
