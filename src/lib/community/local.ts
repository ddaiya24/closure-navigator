import type {Database,Repository,SaleDraft,Post,Comment,User} from './types'
import {CommunityError} from './types'
import {createCommunityService,validImageUrl,validateInput} from './service'
export const STORAGE_KEY='closure-navigator:community-preview:v1'
export const DRAFT_KEY='closure-navigator:community-sale-draft:v1'
const listeners=new Set<()=>void>()
export function subscribe(fn:()=>void){listeners.add(fn);const changed=(event:StorageEvent)=>{if(event.key===null||event.key===STORAGE_KEY)fn()};window.addEventListener('storage',changed);return ()=>{listeners.delete(fn);window.removeEventListener('storage',changed)}}
type StorageLike=Pick<Storage,'getItem'|'setItem'>
let storageWarning=''
export function getStorageWarning(){return storageWarning}
function reportSkipped(count:number){
 const next=count>0?`손상되었거나 연결할 수 없는 저장 항목 ${count}개를 건너뛰었습니다. 정상 항목만 표시하며 원본 저장 데이터는 유지합니다.`:''
 if(storageWarning!==next){storageWarning=next;listeners.forEach(fn=>fn())}
}
function record(value:unknown):value is Record<string,unknown>{return !!value&&typeof value==='object'&&!Array.isArray(value)}
function text(value:unknown):value is string{return typeof value==='string'&&value.trim().length>0}
function user(value:unknown):value is User{return record(value)&&text(value.id)&&text(value.name)}
function timestamp(value:unknown):value is string{return typeof value==='string'&&Number.isFinite(Date.parse(value))}
function validPost(value:unknown):value is Post{
 if(!record(value)||!text(value.id)||!user(value.author)||!timestamp(value.createdAt)||!timestamp(value.updatedAt))return false
 try{validateInput(value)}catch{return false}
 return value.category==='sale'||value.category==='buy'?value.status==='open'||value.status==='closed':value.status===null
}
function validComment(value:unknown,postIds:Set<string>):value is Comment{
 return record(value)&&text(value.id)&&text(value.postId)&&postIds.has(value.postId)&&user(value.author)&&text(value.body)&&value.body.length<=2000&&timestamp(value.createdAt)
}
/** Parse defensively without rewriting the stored JSON. Duplicates and orphan comments are skipped as well. */
export function decodeDatabase(raw:string|null){
 const source:unknown=raw?JSON.parse(raw):{posts:[],comments:[]}
 if(!record(source)||!Array.isArray(source.posts)||!Array.isArray(source.comments))throw new CommunityError('저장된 체험 데이터를 읽을 수 없습니다. 원본 데이터는 변경하지 않았습니다.')
 const posts:Post[]=[];const comments:Comment[]=[];const ids=new Set<string>();const commentIds=new Set<string>()
 let skipped=0
 for(const value of source.posts){if(!validPost(value)||ids.has(value.id)){skipped++;continue}ids.add(value.id);posts.push(value)}
 for(const value of source.comments){if(!validComment(value,ids)||commentIds.has(value.id)){skipped++;continue}commentIds.add(value.id);comments.push(value)}
 return {source,db:{posts,comments},skipped}
}
// Preserve skipped records and unknown metadata even when a later user action saves a valid item.
function mergeRows<T extends {id:string}>(raw:unknown[],original:T[],next:T[]):unknown[]{
 const originals=new Set<unknown>(original);const originalIds=new Set(original.map(row=>row.id));const updated=new Map(next.map(row=>[row.id,row]))
 return [...raw.flatMap(value=>{
  if(!originals.has(value)){
   // An explicit deletion also removes skipped duplicates of that same ID; otherwise a duplicate could reappear.
   if(record(value)&&typeof value.id==='string'&&originalIds.has(value.id)&&!updated.has(value.id))return []
   return [value]
  }
  const replacement=updated.get((value as T).id);return replacement?[replacement]:[]
 }),...next.filter(value=>!originalIds.has(value.id))]
}
export function createLocalRepository(storage?:StorageLike,onSkipped:(count:number)=>void=reportSkipped):Repository{
 const getStorage=()=>storage??window.localStorage
 let queue:Promise<unknown>=Promise.resolve()
 function load(){const result=decodeDatabase(getStorage().getItem(STORAGE_KEY));onSkipped(result.skipped);return result}
 return {
  async read(){return load().db},
  transaction<T>(action:(db:Database)=>T):Promise<T>{
   const task=queue.then(()=>{
    const {source,db}=load();const originalPosts=[...db.posts];const originalComments=[...db.comments]
    const result=action(db)
    const saved={...source,posts:mergeRows(source.posts as unknown[],originalPosts,db.posts),comments:mergeRows(source.comments as unknown[],originalComments,db.comments)}
    getStorage().setItem(STORAGE_KEY,JSON.stringify(saved));listeners.forEach(fn=>fn());return result
   })
   queue=task.catch(()=>{});return task
  },
 }
}
export const previewCommunity=createCommunityService(createLocalRepository())
export function validateDraft(value:unknown):SaleDraft {
  if(!value||typeof value!=='object')throw new CommunityError('사진 초안 형식이 올바르지 않습니다.')
  const v=value as SaleDraft
  if(v.version!==1||typeof v.title!=='string'||v.title.length>100||typeof v.body!=='string'||v.body.length>10000||!Array.isArray(v.images)||v.images.length>6||v.images.some(url=>!validImageUrl(url)))throw new CommunityError('사진 초안 형식이 올바르지 않습니다.')
  if(v.draftId!==undefined&&(typeof v.draftId!=='string'||!v.draftId||v.draftId.length>200))throw new CommunityError('사진 초안 형식이 올바르지 않습니다.')
  return {version:1,title:v.title,body:v.body,images:[...v.images],...(v.draftId?{draftId:v.draftId}:{})}
}
/** Call from a client component after receiving photo module data, then navigate to /community/new?draft=photo. No post is created. */
export function saveSaleDraft(draft:SaleDraft){window.localStorage.setItem(DRAFT_KEY,JSON.stringify(validateDraft(draft)))}
export function readSaleDraft():SaleDraft|null{const raw=window.localStorage.getItem(DRAFT_KEY);return raw?validateDraft(JSON.parse(raw)):null}
export function clearSaleDraft(){window.localStorage.removeItem(DRAFT_KEY)}
