import type {Database,Repository,SaleDraft} from './types'
import {CommunityError} from './types'
import {createCommunityService,validImageUrl} from './service'
export const STORAGE_KEY='closure-navigator:community-preview:v1'
export const DRAFT_KEY='closure-navigator:community-sale-draft:v1'
const listeners=new Set<()=>void>()
export function subscribe(fn:()=>void){listeners.add(fn);const changed=(event:StorageEvent)=>{if(event.key===null||event.key===STORAGE_KEY)fn()};window.addEventListener('storage',changed);return ()=>{listeners.delete(fn);window.removeEventListener('storage',changed)}}
function read():Database {const raw=window.localStorage.getItem(STORAGE_KEY);if(!raw)return {posts:[],comments:[]};const value=JSON.parse(raw) as Database;if(!Array.isArray(value.posts)||!Array.isArray(value.comments))throw new CommunityError('저장된 체험 데이터를 읽을 수 없습니다.');return value}
let queue:Promise<unknown>=Promise.resolve()
const repo:Repository={async read(){return read()},transaction<T>(action:(db:Database)=>T):Promise<T>{const task=queue.then(()=>{const db=read();const result=action(db);window.localStorage.setItem(STORAGE_KEY,JSON.stringify(db));listeners.forEach(fn=>fn());return result});queue=task.catch(()=>{});return task}}
export const previewCommunity=createCommunityService(repo)
export function validateDraft(value:unknown):SaleDraft {
  if(!value||typeof value!=='object')throw new CommunityError('사진 초안 형식이 올바르지 않습니다.')
  const v=value as SaleDraft
  if(v.version!==1||typeof v.title!=='string'||v.title.length>100||typeof v.body!=='string'||v.body.length>10000||!Array.isArray(v.images)||v.images.length>6||v.images.some(url=>!validImageUrl(url)))throw new CommunityError('사진 초안 형식이 올바르지 않습니다.')
  return {version:1,title:v.title,body:v.body,images:[...v.images]}
}
/** Call from a client component after receiving photo module data, then navigate to /community/new?draft=photo. No post is created. */
export function saveSaleDraft(draft:SaleDraft){window.localStorage.setItem(DRAFT_KEY,JSON.stringify(validateDraft(draft)))}
export function readSaleDraft():SaleDraft|null{const raw=window.localStorage.getItem(DRAFT_KEY);return raw?validateDraft(JSON.parse(raw)):null}
export function clearSaleDraft(){window.localStorage.removeItem(DRAFT_KEY)}
