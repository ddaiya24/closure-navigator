'use client'
import { useEffect, useState } from 'react'
import { getImportantPreferences, schedules, subscribeSchedules } from '@/lib/calendar/store'
import type { PersonalSchedule } from '@/lib/calendar/types'
import { koreaToday } from '@/lib/calendar/dates'

export function useSchedules(){
  const [rows,setRows]=useState<PersonalSchedule[]>([])
  const [preferences,setPreferences]=useState<Record<string,boolean>>({})
  const [error,setError]=useState('')
  const [ready,setReady]=useState(false)
  useEffect(()=>{
    let active=true;let revision=0
    async function refresh(){
      const current=++revision
      try{const result=await schedules.list();const prefs=getImportantPreferences();if(active&&current===revision){setRows(result);setPreferences(prefs);setError('')}}
      catch(cause){if(active&&current===revision)setError(cause instanceof Error?cause.message:'저장된 일정을 읽을 수 없습니다.')}
      finally{if(active)setReady(true)}
    }
    const unsubscribe=subscribeSchedules(()=>{void refresh()});void refresh()
    return ()=>{active=false;unsubscribe()}
  },[])
  return {rows,preferences,error,ready}
}
export function useKoreaToday(){
  const [today,setToday]=useState('')
  useEffect(()=>{
    const refresh=()=>setToday(koreaToday());refresh()
    const interval=setInterval(refresh,30000)
    window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh)
    return ()=>{clearInterval(interval);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh)}
  },[])
  return today
}
