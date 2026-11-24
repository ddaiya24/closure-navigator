'use client'
import {useEffect,useState} from 'react'
import {subscribe,getStorageWarning} from '@/lib/community/local'
import type {User} from '@/lib/community/types'
export function usePreview(){
 const [storageWarning,setStorageWarning]=useState('');const [identity,setIdentity]=useState('visitor');const [revision,setRevision]=useState(0)
 useEffect(()=>{try{const saved=sessionStorage.getItem('community-preview-identity');if(saved==='demo-a'||saved==='demo-b')setIdentity(saved)}catch{};setStorageWarning(getStorageWarning());return subscribe(()=>{setRevision(value=>value+1);setStorageWarning(getStorageWarning())})},[])
 function changeIdentity(value:string){setIdentity(value);try{sessionStorage.setItem('community-preview-identity',value)}catch{}}
 const user:User|null=identity==='visitor'?null:{id:identity,name:identity==='demo-a'?'체험 사용자 A':'체험 사용자 B'}
 return {user,storageWarning,identity,setIdentity:changeIdentity,revision}
}
