'use client'
import Link from 'next/link'
import {useRouter} from 'next/navigation'
import {useEffect,useState} from 'react'
import type {FormEvent} from 'react'
import type {Post,Comment} from '@/lib/community/types'
import {CATEGORIES} from '@/lib/community/types'
import {previewCommunity} from '@/lib/community/local'
import {usePreview} from './useCommunity'
import {CommunityShell} from './CommunityShell'
import styles from './Community.module.css'
export function PostDetail({id}:{id:string}){
 const session=usePreview();const router=useRouter();const [post,setPost]=useState<Post|null>(null);const [comments,setComments]=useState<Comment[]>([]);const [body,setBody]=useState('');const [error,setError]=useState('');const [busy,setBusy]=useState(false)
 useEffect(()=>{let active=true;previewCommunity.detail(id).then(value=>{if(active){setPost(value.post);setComments(value.comments);setError('')}}).catch(cause=>{if(active){setPost(null);setError(cause.message)}});return ()=>{active=false}},[id,session.revision])
 async function run(action:()=>Promise<unknown>){setBusy(true);setError('');try{await action()}catch(cause){setError(cause instanceof Error?cause.message:'처리하지 못했습니다.')}finally{setBusy(false)}}
 function comment(event:FormEvent){event.preventDefault();void run(async()=>{await previewCommunity.comment(session.user,id,body);setBody('')})}
 const own=!!post&&session.user?.id===post.author.id
 return <CommunityShell {...session}><Link href="/community" className={styles.back}>목록으로</Link>{error&&<p role="alert" className={styles.error}>{error}</p>}{post?<><article className={styles.detail}><div className={styles.meta}><span className={`${styles.tag} ${styles[post.category]}`}>{CATEGORIES[post.category]}</span>{post.status&&<span className={post.status==='closed'?styles.closed:styles.open}>{post.status==='closed'?'마감':'거래 중'}</span>}</div><h1>{post.title}</h1><div className={styles.detailMeta}><span>{post.author.name}</span><time>{new Date(post.createdAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})}</time></div><p className={styles.body}>{post.body}</p>{post.images.length>0&&<div className={styles.gallery}>{post.images.map(url=><img key={url} src={url} alt="게시글 첨부 사진"/>)}</div>}{own&&<div className={styles.actions}>{post.status==='open'&&<button className={styles.secondary} disabled={busy} onClick={()=>{void run(()=>previewCommunity.close(session.user,id))}}>거래 마감</button>}<Link href={`/community/${id}/edit`} className={styles.secondary}>수정</Link><button className={styles.danger} disabled={busy} onClick={()=>{if(window.confirm('글과 댓글을 모두 삭제할까요?'))void run(async()=>{await previewCommunity.remove(session.user,id);router.push('/community')})}}>삭제</button></div>}</article>
 <section className={styles.comments}><h2>{post.category==='qa'?'답변':'댓글'} <span>{comments.length}</span></h2>{comments.length?comments.map(item=><article key={item.id} className={styles.comment}><div className={styles.meta}><strong>{item.author.name}</strong><time>{new Date(item.createdAt).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'})}</time></div><p>{item.body}</p></article>):<p className={styles.muted}>아직 {post.category==='qa'?'답변이':'댓글이'} 없습니다. 첫 이야기를 남겨보세요.</p>}<form onSubmit={comment}><label>{post.category==='qa'?'답변 작성':'댓글 작성'}<textarea aria-label={post.category==='qa'?'답변 내용':'댓글 내용'} required maxLength={2000} rows={3} value={body} onChange={event=>setBody(event.target.value)} disabled={!session.user||busy} placeholder={session.user?'따뜻하고 도움이 되는 이야기를 남겨주세요.':'체험 사용자를 선택하면 작성할 수 있습니다.'}/></label><div className={styles.actions}><button className={styles.primary} disabled={!session.user||busy}>{post.category==='qa'?'답변 등록':'댓글 등록'}</button></div></form></section></>:!error&&<p role="status">게시글을 불러오는 중…</p>}</CommunityShell>
}
