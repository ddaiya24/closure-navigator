'use client'
import type {ReactNode} from 'react'
import type {StoreMode} from '@/lib/community/store/types'
import styles from './Community.module.css'
import {RevealGroup} from '@/components/shared/motion'
// hero: 화면 머리 띠 (Stitch 디자인, 2026-11-25). 커뮤니티 CSS(.root h1 등)가 닿지 않도록 바깥에 그린다
const NOTICE:Record<StoreMode|'loading',{title:string;body:string}>={
 local:{title:'로컬 체험 모드',body:'이 브라우저에 저장된 예시 게시글을 볼 수 있어요.'},
 db:{title:'커뮤니티 이용 안내',body:'게시글은 누구나 볼 수 있어요. 글과 댓글을 쓰려면 로그인해 주세요.'},
 loading:{title:'커뮤니티',body:'커뮤니티를 준비하는 중이에요…'},
}
// accountName: 로그인한 아이디 (2026-12-05) — 있으면 체험 상태 선택 대신 '내 아이디로 참여 중'
export function CommunityShell({children,identity,setIdentity,storageWarning='',hero,mode=null,localDemo=false,sessionError='',accountName=null}:{children:ReactNode;identity:string;setIdentity:(value:string)=>void;storageWarning?:string;hero?:ReactNode;mode?:StoreMode|null;localDemo?:boolean;sessionError?:string;accountName?:string|null}){const notice=accountName?{title:'내 아이디로 참여 중',body:`${accountName} 아이디로 글과 댓글을 써요. 글은 모든 사용자에게 공유돼요.`}:NOTICE[mode??'loading'];return <>{hero}<div className={styles.root}>
 {/* 앱 이름·메뉴는 공통 메뉴(AppNav)가 그린다 (2026-11-25 디자인 통일) */}
 <RevealGroup as="main" className={styles.main}><div className={styles.preview}><div><strong>{notice.title}</strong><p>{notice.body}</p></div>{localDemo&&<label>체험 상태<select aria-label="체험 상태" value={identity} onChange={event=>setIdentity(event.target.value)}><option value="visitor">방문자</option><option value="demo-a">체험 사용자 A</option><option value="demo-b">체험 사용자 B</option></select></label>}</div>{sessionError&&<p className={styles.error} role="alert">{sessionError}</p>}{storageWarning&&<p className={styles.notice} role="status">{storageWarning}</p>}{children}</RevealGroup>
 </div></>}
