'use client'
import { PageHero } from '@/components/shared/PageHero'
import Link from 'next/link'
import { ROUTES } from '@/lib/shared/routes'
import {useEffect,useRef,useState} from 'react'
import type {ReactNode} from 'react'
import {CATEGORIES} from '@/lib/community/types'
import {HelpCircle,MessageSquare,Plus,Search,ShoppingBag,Tag} from 'lucide-react'
import type {Post} from '@/lib/community/types'
import {useCommunity} from './useCommunity'
import {RevealGroup,useSlidingIndicator} from '@/components/shared/motion'
import {CommunityShell} from './CommunityShell'
import styles from './Community.module.css'
export function CommunityPage(){
 const session=useCommunity();const {store}=session;const [category,setCategory]=useState('all');const [query,setQuery]=useState('');const [rows,setRows]=useState<Post[]>([]);const [error,setError]=useState('');const [loading,setLoading]=useState(true);const shown=useRef('');const [swapped,setSwapped]=useState(false);const tabsRef=useSlidingIndicator<HTMLDivElement>([category])
 // 다시 읽기(창으로 돌아옴·다른 탭 변경)는 목록을 그대로 둔 채 바꾸고, 게시판·검색어가 바뀔 때만 '불러오는 중'을 보인다
 // DB 모드는 검색어를 칠 때마다 서버에 묻지 않도록 잠깐(0.25초) 기다렸다 읽는다
 useEffect(()=>{if(!store)return;let active=true;const key=`${store.mode}|${category}|${query}`;if(shown.current!==key){shown.current=key;setLoading(true)}const timer=setTimeout(()=>{store.listPosts(category,query).then(value=>{if(active){setRows(value);setError('')}}).catch(cause=>{if(active)setError(store.mode==='local'?'체험 데이터를 읽을 수 없습니다. 브라우저 저장소를 확인해주세요.':cause instanceof Error?cause.message:'글 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.')}).finally(()=>{if(active)setLoading(false)})},store.mode==='db'&&query?250:0);return ()=>{active=false;clearTimeout(timer)}},[store,category,query,session.revision])
 const canOpenEditor=!!session.user||session.localDemo
 return <CommunityShell {...session} hero={<PageHero feature="community" eyebrow="사장님 커뮤니티" title="커뮤니티" lead="물건을 나누고 궁금한 점을 묻는 소상공인 커뮤니티" actions={<Link className="hero-button" href={canOpenEditor?"/community/new":ROUTES.login}><Plus size={16} strokeWidth={2} aria-hidden="true"/>{canOpenEditor?"글쓰기":"로그인하고 글쓰기"}</Link>}/>}>
 <div className={styles.toolbar}><div ref={tabsRef} role="tablist" aria-label="게시판" className={styles.tabs}><span className={`motion-indicator ${styles.tabIndicator}`} aria-hidden="true"/>{[['all','전체'],...Object.entries(CATEGORIES)].map(([key,label])=><button role="tab" aria-selected={category===key} data-indicator-active={category===key?'true':undefined} className={category===key?styles.activeTab:''} key={key} onClick={()=>{setCategory(key);setSwapped(true)}}>{label}</button>)}</div><label className={styles.search}><Search className={styles.searchIcon} size={16} strokeWidth={1.5} aria-hidden="true"/><input aria-label="제목과 본문 검색" value={query} onChange={event=>setQuery(event.target.value)} placeholder="제목이나 본문으로 검색"/></label></div>
 <div className={styles.listHeading}><h2>{category==='all'?'전체 게시글':CATEGORIES[category as keyof typeof CATEGORIES]}</h2><span>{rows.length}개의 이야기</span></div>
 {error&&<p role="alert" className={styles.error}>{error}</p>}{session.sessionError?null:loading?<p role="status">게시글을 불러오는 중…</p>:rows.length?<ListBox swapped={swapped} listKey={`${category}|${query}`}>{rows.map(row=><Link href={`/community/${row.id}`} key={row.id} className={styles.postRow}><div className={styles.thumb}>{row.images[0]?<img src={row.images[0]} alt="게시글 사진"/>:<span aria-hidden="true">{row.category==='qa'?<HelpCircle size={18} strokeWidth={1.5}/>:row.category==='sale'?<Tag size={18} strokeWidth={1.5}/>:row.category==='buy'?<ShoppingBag size={18} strokeWidth={1.5}/>:<MessageSquare size={18} strokeWidth={1.5}/>}</span>}</div><div className={styles.postContent}><div className={styles.meta}><span className={`${styles.tag} ${styles[row.category]}`}>{CATEGORIES[row.category]}</span>{row.status&&<span className={row.status==='closed'?styles.closed:styles.open}>{row.status==='closed'?'마감':'거래 중'}</span>}</div><h3>{row.title}</h3><p>{row.body}</p><div className={styles.meta}><span>{row.author.name}</span><time>{new Date(row.createdAt).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'})}</time></div></div><span className={styles.read}>보기</span></Link>)}</ListBox>:<div className={styles.empty}><span aria-hidden="true"><MessageSquare size={18} strokeWidth={1.5}/></span><h3>{query?'검색 결과가 없어요':'첫 이야기를 나눠주세요'}</h3><p>{query?'다른 검색어나 게시판을 선택해보세요.':'판매·구매부터 작은 질문까지, 편하게 남겨보세요.'}</p><Link href={canOpenEditor?"/community/new":ROUTES.login}>{canOpenEditor?"새 글 작성하기":"로그인하고 글쓰기"}</Link></div>}
 </CommunityShell>
}

/**
 * 게시글 목록 (2026-12-03): 처음에는 위에서부터 차례로 떠오르고, 게시판·검색어를 바꾸면 목록이 페이드로 바뀐다.
 * 창으로 돌아와 다시 읽을 때는(같은 key) 효과 없이 내용만 바뀐다
 */
function ListBox({swapped,listKey,children}:{swapped:boolean;listKey:string;children:ReactNode}){
 return swapped?<div key={listKey} className={`${styles.list} motion-fade-in`}>{children}</div>:<RevealGroup className={styles.list}>{children}</RevealGroup>
}
