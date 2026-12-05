'use client'
import Link from 'next/link'
import { ROUTES } from '@/lib/shared/routes'
import {useRouter} from 'next/navigation'
import {useEffect,useRef,useState} from 'react'
import type {FormEvent} from 'react'
import type {Post,Comment} from '@/lib/community/types'
import {CATEGORIES} from '@/lib/community/types'
import {useCommunity} from './useCommunity'
import {CommunityShell} from './CommunityShell'
import styles from './Community.module.css'
export function PostDetail({id}:{id:string}){
 const session=useCommunity();const {store}=session;const router=useRouter();const [post,setPost]=useState<Post|null>(null);const [comments,setComments]=useState<Comment[]>([]);const [body,setBody]=useState('');const [error,setError]=useState('');const [busy,setBusy]=useState(false);const [addedId,setAddedId]=useState('')
 // 조회수는 이 화면에서 글을 처음 열 때만 올린다 (다시 읽기는 올리지 않음)
 const viewed=useRef('');const working=useRef(false)
 useEffect(()=>{if(!store)return;let active=true;const countView=viewed.current!==id;viewed.current=id;store.getPost(id,{countView}).then(value=>{if(active){setPost(value.post);setComments(value.comments);setError('')}}).catch(cause=>{if(active){setPost(null);setError(cause instanceof Error?cause.message:'글을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.')}});return ()=>{active=false}},[store,id,session.revision])
 // 저장 중에는 같은 동작이 두 번 실행되지 않게 막는다 (빠른 두 번 클릭 포함)
 async function run(action:()=>Promise<unknown>){if(working.current)return;working.current=true;setBusy(true);setError('');try{await action()}catch(cause){setError(cause instanceof Error?cause.message:'처리하지 못했습니다.')}finally{working.current=false;setBusy(false)}}
 function comment(event:FormEvent){event.preventDefault();if(!store||!session.user)return;void run(async()=>{const added=await store.createComment(session.user,id,body);setAddedId(added.id);setBody('')})}
 const own=!!post&&session.user?.id===post.author.id
 return <CommunityShell {...session}><Link href="/community" className={styles.back}>목록으로</Link>{error&&<p role="alert" className={styles.error}>{error}</p>}{post?<><article className={styles.detail}><div className={styles.meta}><span className={`${styles.tag} ${styles[post.category]}`}>{CATEGORIES[post.category]}</span>{post.status&&<span className={post.status==='closed'?styles.closed:styles.open}>{post.status==='closed'?'마감':'거래 중'}</span>}</div><h1>{post.title}</h1><div className={styles.detailMeta}><span>{post.author.name}</span><time>{new Date(post.createdAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})}</time></div><p className={styles.body}>{post.body}</p>{post.images.length>0&&<div className={styles.gallery}>{post.images.map(url=><img key={url} src={url} alt="게시글 첨부 사진"/>)}</div>}{own&&<div className={styles.actions}>{post.status==='open'&&<button className={styles.secondary} disabled={busy} onClick={()=>{if(store)void run(()=>store.closePost(session.user,id))}}>거래 마감</button>}<Link href={`/community/${id}/edit`} className={styles.secondary}>수정</Link><button className={styles.danger} disabled={busy} onClick={()=>{if(window.confirm('글과 댓글을 모두 삭제할까요?'))if(store)void run(async()=>{await store.deletePost(session.user,id);router.push('/community')})}}>삭제</button></div>}</article>
 <section className={styles.comments}><h2>{post.category==='qa'?'답변':'댓글'} <span>{comments.length}</span></h2>{comments.length?comments.map(item=><article key={item.id} className={`${styles.comment} ${item.id===addedId?'motion-rise-in':''}`}><div className={styles.meta}><strong>{item.author.name}</strong><time>{new Date(item.createdAt).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'})}</time></div><p>{item.body}</p></article>):<p className={styles.muted}>아직 {post.category==='qa'?'답변이':'댓글이'} 없습니다. 첫 이야기를 남겨보세요.</p>}<form onSubmit={comment}><label>{post.category==='qa'?'답변 작성':'댓글 작성'}<textarea aria-label={post.category==='qa'?'답변 내용':'댓글 내용'} required maxLength={store?.limits.commentMax??2000} rows={3} value={body} onChange={event=>setBody(event.target.value)} disabled={!session.user||busy} placeholder={session.user?'따뜻하고 도움이 되는 이야기를 남겨주세요.':session.localDemo?'상단에서 체험 사용자를 선택해 주세요.':'로그인 후 작성할 수 있어요.'}/></label><div className={styles.actions}>{!session.user&&!session.localDemo&&<Link href={ROUTES.login} className={styles.secondary}>로그인</Link>}<button className={styles.primary} disabled={!session.user||busy}>{post.category==='qa'?'답변 등록':'댓글 등록'}</button></div></form></section></>:!error&&!session.sessionError&&<p role="status">게시글을 불러오는 중…</p>}</CommunityShell>
}
