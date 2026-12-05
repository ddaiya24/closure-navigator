'use client'
import Link from 'next/link'
import { ROUTES } from '@/lib/shared/routes'
import {Loader2} from 'lucide-react'
import {useRouter} from 'next/navigation'
import {useEffect,useRef,useState} from 'react'
import type {FormEvent} from 'react'
import {validImageUrl} from '@/lib/community/service'
import {CATEGORIES} from '@/lib/community/types'
import type {PostInput} from '@/lib/community/types'
import {clearSaleDraft,readSaleDraft} from '@/lib/community/local'
import type {PostOrigin} from '@/lib/community/store/types'
import {CommunityShell} from './CommunityShell'
import {useCommunity} from './useCommunity'
import styles from './Community.module.css'
export function PostEditor({id}:{id?:string}){
 const session=useCommunity();const {store}=session;const router=useRouter();const [input,setInput]=useState<PostInput>({category:'sale',title:'',body:'',images:[]});const [imageText,setImageText]=useState('');const [owner,setOwner]=useState<string|null>(null);const [ready,setReady]=useState(!id);const [error,setError]=useState('');const [busy,setBusy]=useState(false);const [draft,setDraft]=useState(false);const [origin,setOrigin]=useState<PostOrigin|undefined>()
 useEffect(()=>{if(!store)return;let active=true;if(id)store.getPost(id).then(value=>{if(active){setInput(value.post);setImageText(value.post.images.join('\n'));setOwner(value.post.author.id);setReady(true)}}).catch(error=>{if(active)setError(error instanceof Error?error.message:'글을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.')});else if(new URLSearchParams(window.location.search).get('draft')==='photo')loadDraft();return ()=>{active=false}},[id,store])
 function loadDraft(){try{const value=readSaleDraft();if(!value)throw new Error('받은 사진 초안이 없습니다.');setInput({category:'sale',title:value.title,body:value.body,images:value.images});setImageText(value.images.join('\n'));setDraft(true);setOrigin({source:'disposal',disposalDraftId:value.draftId??null});setError('')}catch(cause){setError(cause instanceof Error?cause.message:'초안을 읽지 못했습니다.')}}
 const editable=!!session.user&&(!id||owner===session.user.id)
 const submitting=useRef(false)
 const completed=useRef(false)
 const currentImages=imageText.split(/\r?\n/).map(value=>value.trim()).filter(Boolean)
 const previewImages=currentImages.filter(validImageUrl)
 async function submit(event:FormEvent){
  event.preventDefault()
  if(submitting.current||completed.current)return
  submitting.current=true;setBusy(true);setError('')
  let result
  try{
   if(!editable||!store)throw new Error('로그인 후 게시글을 작성해 주세요.')
   const data={...input,images:currentImages}
   // 물품 정리에서 받은 초안이면 출처(disposal)와 초안 ID를 함께 저장한다 (DB 모드)
   result=id?await store.updatePost(session.user,id,data):await store.createPost(session.user,data,origin)
  }catch(cause){
   setError(cause instanceof Error?cause.message:'저장하지 못했습니다.')
   submitting.current=false;setBusy(false);return
  }
  // Persistence is the commit point. Cleanup cannot turn a successful post into a retry.
  completed.current=true
  if(draft){try{clearSaleDraft()}catch{/* Keep registration successful even if draft cleanup is blocked. */}}
  router.replace(`/community/${result.id}`)
 }

 return <CommunityShell {...session}><Link href="/community" className={styles.back}>목록으로</Link><div className={styles.intro}><div><h1>{id?'게시글 수정':'새 글 쓰기'}</h1><p>서로에게 도움이 되는 정보를 나눠주세요.</p></div></div>{!session.user&&<p className={styles.notice}>{session.localDemo?'상단에서 체험 사용자를 선택해 주세요.':<><Link href={ROUTES.login}>로그인</Link> 후 게시글을 작성할 수 있어요.</>}</p>}{id&&ready&&session.user&&owner!==session.user.id&&<p role="alert" className={styles.error}>작성자만 수정할 수 있습니다.</p>}
 {error&&<p role="alert" className={styles.error}>{error}</p>}{!ready&&!error&&!session.sessionError&&<p role="status">게시글을 불러오는 중…</p>}{ready&&<form className={styles.editor} onSubmit={submit}>{!id&&<div className={styles.draftBar}><div><strong>사진 기능에서 받은 판매글</strong><p>초안을 불러온 뒤 내용을 확인하고 등록해주세요.</p></div><button type="button" className={styles.secondary} disabled={!editable||busy} onClick={loadDraft}>사진 초안 불러오기</button></div>}{draft&&<p role="status" className={styles.notice}>사진 초안을 불러왔습니다. 아직 게시되지 않았습니다.</p>}
 <fieldset disabled={!editable||busy}><label>게시판<select aria-label="게시판 선택" value={input.category} disabled={!!id||draft} onChange={event=>setInput({...input,category:event.target.value as PostInput['category']})}>{Object.entries(CATEGORIES).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label><label>제목<input required maxLength={100} value={input.title} onChange={event=>setInput({...input,title:event.target.value})} placeholder="제목을 입력해주세요"/></label><label>본문<textarea required rows={10} maxLength={store?.limits.bodyMax??10000} value={input.body} onChange={event=>setInput({...input,body:event.target.value})} placeholder="물품 상태나 거래 조건, 궁금한 내용을 자세히 적어주세요"/></label><label>사진 주소 (선택)<textarea rows={3} value={imageText} onChange={event=>setImageText(event.target.value)} placeholder={`HTTPS 사진 주소를 한 줄에 하나씩, 최대 ${store?.limits.imagesMax??6}개`}/></label></fieldset>
 {previewImages.length>0&&<div className={styles.gallery}>{previewImages.map((url,index)=><img key={`${index}:${url}`} src={url} alt={draft?"판매글 초안 사진":"게시글 사진 미리보기"}/>)}</div>}<div className={styles.actions}><Link href="/community" className={styles.secondary}>취소</Link><button className={styles.primary} disabled={!editable||busy}>{busy?<><Loader2 size={14} strokeWidth={2} className="mr-1 inline-block animate-spin align-[-2px] motion-reduce:animate-none" aria-hidden="true"/>저장 중…</>:id?'수정 저장':'등록'}</button></div></form>}</CommunityShell>
}
