'use client'
import {useEffect,useMemo,useState} from 'react'
import {DEMO_USERS,isDemoKey} from '@/lib/community/demoUsers'
import {createApiStore,fetchCommunitySession} from '@/lib/community/store/apiStore'
import {localStore} from '@/lib/community/store/localStore'
import type {Actor,CommunityStore,StoreMode} from '@/lib/community/store/types'

/**
 * 커뮤니티 화면 공통 상태 (2026-12-03 DB 연결).
 * - 서버(/api/community/session)에 물어 DATABASE_URL이 있으면 DB 모드(apiStore), 없으면 로컬 체험 모드(localStore)
 * - 체험 상태(방문자·A·B) 선택은 그대로. DB 모드의 사용자 id는 서버가 알려 준 users.id
 * - 화면은 store(공통 인터페이스)만 쓴다. 모드를 알기 전에는 store가 null
 */
const apiStore=createApiStore()

export function useCommunity(){
 const [identity,setIdentity]=useState('visitor');const [revision,setRevision]=useState(0);const [storageWarning,setStorageWarning]=useState('')
 const [mode,setMode]=useState<StoreMode|null>(null);const [dbUser,setDbUser]=useState<{key:string;id:string;name:string}|null>(null);const [sessionError,setSessionError]=useState('')
 useEffect(()=>{try{const saved=sessionStorage.getItem('community-preview-identity');if(isDemoKey(saved))setIdentity(saved)}catch{}},[])
 // 모드와 (DB 모드면) 지금 체험 사용자의 users.id를 서버에 묻는다. 체험 사용자를 바꿀 때마다 다시
 useEffect(()=>{let active=true
  fetchCommunitySession(isDemoKey(identity)?identity:null).then(session=>{if(!active)return;setSessionError('');setMode(session.mode);setDbUser(session.mode==='db'&&session.user?{key:identity,...session.user}:null)}).catch(cause=>{if(active)setSessionError(cause instanceof Error?cause.message:'커뮤니티에 연결하지 못했어요. 잠시 후 새로고침해 주세요.')})
  return ()=>{active=false}},[identity])
 const store:CommunityStore|null=mode==='db'?apiStore:mode==='local'?localStore:null
 useEffect(()=>{if(!store)return;setStorageWarning(store.storageWarning());return store.subscribe(()=>{setRevision(value=>value+1);setStorageWarning(store.storageWarning())})},[store])
 function changeIdentity(value:string){setIdentity(value);try{sessionStorage.setItem('community-preview-identity',value)}catch{}}
 const user=useMemo<Actor|null>(()=>{
  if(!isDemoKey(identity)||!mode)return null
  if(mode==='local')return {id:identity,name:DEMO_USERS[identity].name,demoKey:identity}
  // 체험 사용자를 바꾼 직후 서버 응답 전에는 이전 사용자 값을 쓰지 않는다
  return dbUser?.key===identity?{id:dbUser.id,name:dbUser.name,demoKey:identity}:null
 },[identity,mode,dbUser])
 return {store,mode,sessionError,user,storageWarning,identity,setIdentity:changeIdentity,revision}
}
