import {CATEGORIES,CommunityError} from './types'
import type {Database,PostInput,Repository,User} from './types'
export function validateInput(value:unknown):PostInput {
  if(!value||typeof value!=='object')throw new CommunityError('글 내용을 입력해주세요.')
  const v=value as PostInput
  if(!Object.hasOwn(CATEGORIES,v.category))throw new CommunityError('게시판을 선택해주세요.')
  if(typeof v.title!=='string'||!v.title.trim()||v.title.trim().length>100)throw new CommunityError('제목은 1~100자로 입력해주세요.')
  if(typeof v.body!=='string'||!v.body.trim()||v.body.length>10000)throw new CommunityError('본문은 1~10,000자로 입력해주세요.')
  if(!Array.isArray(v.images)||v.images.length>6||v.images.some(url=>!validImageUrl(url)))throw new CommunityError('사진은 HTTPS 주소로 최대 6개까지 등록할 수 있습니다.')
  return {category:v.category,title:v.title.trim(),body:v.body.trim(),images:[...v.images]}
}
export function validImageUrl(value:unknown):value is string {
  if(typeof value!=='string'||value.length>2048)return false
  try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password}catch{return false}
}
function actor(user:User|null):User {if(!user?.id)throw new CommunityError('로그인이 필요합니다.',401);return {id:user.id,name:user.name}}
function post(db:Database,id:string){const value=db.posts.find(p=>p.id===id);if(!value)throw new CommunityError('게시글을 찾을 수 없습니다.',404);return value}
function own(db:Database,id:string,user:User|null){const who=actor(user);const item=post(db,id);if(item.author.id!==who.id)throw new CommunityError('작성자만 변경할 수 있습니다.',403);return item}
export function createCommunityService(repo:Repository){return {
  async list(category='all',query=''){const db=await repo.read();const keyword=query.trim().toLocaleLowerCase();return db.posts.filter(p=>(category==='all'||p.category===category)&&(!keyword||`${p.title}\n${p.body}`.toLocaleLowerCase().includes(keyword))).sort((a,b)=>b.createdAt.localeCompare(a.createdAt))},
  async detail(id:string){const db=await repo.read();return {post:post(db,id),comments:db.comments.filter(c=>c.postId===id).sort((a,b)=>a.createdAt.localeCompare(b.createdAt))}},
  create(user:User|null,input:unknown){return repo.transaction(db=>{const author=actor(user);const data=validateInput(input);const now=new Date().toISOString();const item={...data,id:crypto.randomUUID(),author,status:(data.category==='sale'||data.category==='buy'?'open':null) as 'open'|null,createdAt:now,updatedAt:now};db.posts.push(item);return item})},
  update(user:User|null,id:string,input:unknown){return repo.transaction(db=>{const item=own(db,id,user);const data=validateInput(input);if(data.category!==item.category)throw new CommunityError('게시판은 수정할 수 없습니다.');Object.assign(item,data,{updatedAt:new Date().toISOString()});return item})},
  remove(user:User|null,id:string){return repo.transaction(db=>{own(db,id,user);db.posts=db.posts.filter(p=>p.id!==id);db.comments=db.comments.filter(c=>c.postId!==id)})},
  close(user:User|null,id:string){return repo.transaction(db=>{const item=own(db,id,user);if(item.category!=='sale'&&item.category!=='buy')throw new CommunityError('판매·구매 글만 마감할 수 있습니다.');item.status='closed';item.updatedAt=new Date().toISOString();return item})},
  comment(user:User|null,id:string,body:unknown){return repo.transaction(db=>{const author=actor(user);post(db,id);if(typeof body!=='string'||!body.trim()||body.length>2000)throw new CommunityError('댓글은 1~2,000자로 입력해주세요.');const item={id:crypto.randomUUID(),postId:id,author,body:body.trim(),createdAt:new Date().toISOString()};db.comments.push(item);return item})},
}}
