'use client'
import Link from 'next/link'
import type {ReactNode} from 'react'
import styles from './Community.module.css'
export function CommunityShell({children,identity,setIdentity,storageWarning=''}:{children:ReactNode;identity:string;setIdentity:(value:string)=>void;storageWarning?:string}){return <div className={styles.root}>
 <header className={styles.header}><Link href="/community" className={styles.brand}><span>↗</span> 다음걸음 <small>소상공인 폐업 지원</small></Link><span className={styles.headerLabel}>함께 준비하는 다음 걸음</span></header>
 <main className={styles.main}><div className={styles.preview}><div><strong>로컬 체험 모드</strong><p>공통 로그인·DB 연결 전 화면입니다. 글은 이 브라우저에만 저장되며 다른 사용자와 공유되지 않습니다.</p></div><label>체험 상태<select aria-label="체험 상태" value={identity} onChange={event=>setIdentity(event.target.value)}><option value="visitor">방문자</option><option value="demo-a">체험 사용자 A</option><option value="demo-b">체험 사용자 B</option></select></label></div>{storageWarning&&<p className={styles.notice} role="status">{storageWarning}</p>}{children}</main>
 </div>}
