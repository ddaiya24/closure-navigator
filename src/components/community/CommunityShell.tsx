'use client'
import type {ReactNode} from 'react'
import styles from './Community.module.css'
// hero: 화면 머리 띠 (Stitch 디자인, 2026-11-25). 커뮤니티 CSS(.root h1 등)가 닿지 않도록 바깥에 그린다
export function CommunityShell({children,identity,setIdentity,storageWarning='',hero}:{children:ReactNode;identity:string;setIdentity:(value:string)=>void;storageWarning?:string;hero?:ReactNode}){return <>{hero}<div className={styles.root}>
 {/* 앱 이름·메뉴는 공통 메뉴(AppNav)가 그린다 (2026-11-25 디자인 통일) */}
 <main className={styles.main}><div className={styles.preview}><div><strong>로컬 체험 모드</strong><p>공통 로그인·DB 연결 전 화면입니다. 글은 이 브라우저에만 저장되며 다른 사용자와 공유되지 않습니다.</p></div><label>체험 상태<select aria-label="체험 상태" value={identity} onChange={event=>setIdentity(event.target.value)}><option value="visitor">방문자</option><option value="demo-a">체험 사용자 A</option><option value="demo-b">체험 사용자 B</option></select></label></div>{storageWarning&&<p className={styles.notice} role="status">{storageWarning}</p>}{children}</main>
 </div></>}
