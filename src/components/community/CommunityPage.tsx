'use client'
import { PageHero } from '@/components/shared/PageHero'
import Link from 'next/link'
import {useEffect,useState} from 'react'
import {CATEGORIES} from '@/lib/community/types'
import {HelpCircle,MessageSquare,Plus,Search,ShoppingBag,Tag} from 'lucide-react'
import type {Post} from '@/lib/community/types'
import {previewCommunity} from '@/lib/community/local'
import {usePreview} from './useCommunity'
import {CommunityShell} from './CommunityShell'
import styles from './Community.module.css'
export function CommunityPage(){
 const session=usePreview();const [category,setCategory]=useState('all');const [query,setQuery]=useState('');const [rows,setRows]=useState<Post[]>([]);const [error,setError]=useState('');const [loading,setLoading]=useState(true)
 useEffect(()=>{let active=true;setLoading(true);previewCommunity.list(category,query).then(value=>{if(active){setRows(value);setError('')}}).catch(()=>{if(active)setError('체험 데이터를 읽을 수 없습니다. 브라우저 저장소를 확인해주세요.')}).finally(()=>{if(active)setLoading(false)});return ()=>{active=false}},[category,query,session.revision])
 return <CommunityShell {...session} hero={<PageHero feature="community" eyebrow="사장님 커뮤니티" title="커뮤니티" lead="물건을 나누고 궁금한 점을 묻는 소상공인 커뮤니티" actions={<Link className="hero-button" href="/community/new"><Plus size={16} strokeWidth={2} aria-hidden="true"/>글쓰기</Link>}/>}>
 <div className={styles.toolbar}><div role="tablist" aria-label="게시판" className={styles.tabs}>{[['all','전체'],...Object.entries(CATEGORIES)].map(([key,label])=><button role="tab" aria-selected={category===key} className={category===key?styles.activeTab:''} key={key} onClick={()=>setCategory(key)}>{label}</button>)}</div><label className={styles.search}><Search className={styles.searchIcon} size={16} strokeWidth={1.5} aria-hidden="true"/><input aria-label="제목과 본문 검색" value={query} onChange={event=>setQuery(event.target.value)} placeholder="제목이나 본문으로 검색"/></label></div>
 <div className={styles.listHeading}><h2>{category==='all'?'전체 게시글':CATEGORIES[category as keyof typeof CATEGORIES]}</h2><span>{rows.length}개의 이야기</span></div>
 {error&&<p role="alert" className={styles.error}>{error}</p>}{loading?<p role="status">게시글을 불러오는 중…</p>:rows.length?<div className={styles.list}>{rows.map(row=><Link href={`/community/${row.id}`} key={row.id} className={styles.postRow}><div className={styles.thumb}>{row.images[0]?<img src={row.images[0]} alt="게시글 사진"/>:<span aria-hidden="true">{row.category==='qa'?<HelpCircle size={18} strokeWidth={1.5}/>:row.category==='sale'?<Tag size={18} strokeWidth={1.5}/>:row.category==='buy'?<ShoppingBag size={18} strokeWidth={1.5}/>:<MessageSquare size={18} strokeWidth={1.5}/>}</span>}</div><div className={styles.postContent}><div className={styles.meta}><span className={`${styles.tag} ${styles[row.category]}`}>{CATEGORIES[row.category]}</span>{row.status&&<span className={row.status==='closed'?styles.closed:styles.open}>{row.status==='closed'?'마감':'거래 중'}</span>}</div><h3>{row.title}</h3><p>{row.body}</p><div className={styles.meta}><span>{row.author.name}</span><time>{new Date(row.createdAt).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'})}</time></div></div><span className={styles.read}>보기</span></Link>)}</div>:<div className={styles.empty}><span aria-hidden="true"><MessageSquare size={18} strokeWidth={1.5}/></span><h3>{query?'검색 결과가 없어요':'첫 이야기를 나눠주세요'}</h3><p>{query?'다른 검색어나 게시판을 선택해보세요.':'판매·구매부터 작은 질문까지, 편하게 남겨보세요.'}</p><Link href="/community/new">새 글 작성하기</Link></div>}
 </CommunityShell>
}
