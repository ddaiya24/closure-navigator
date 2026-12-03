'use client'
import {useEffect,useId,useRef} from 'react'
import type {ReactNode} from 'react'
import {useDialogExit} from '@/components/shared/motion'
// exiting: 닫히는 중 0.2초 닫힘 효과 (앱 공통 .motion-dialog, useExitPresence, 2026-12-03)
export function CalendarDialog({title,onClose,children,exiting=false}:{title:string;onClose:()=>void;children:ReactNode;exiting?:boolean}){
 const ref=useRef<HTMLDialogElement>(null);const id=useId();useDialogExit(ref,exiting)
 useEffect(()=>{const node=ref.current;node?.showModal();return ()=>node?.close()},[])
 return <dialog ref={ref} className="schedule-dialog motion-dialog" data-exiting={exiting?'true':undefined} aria-labelledby={id} onCancel={event=>{event.preventDefault();onClose()}}>
  <div className="dialog-heading"><h2 id={id}>{title}</h2><button type="button" className="icon" aria-label="닫기" onClick={onClose}>×</button></div>
  {children}
  <div className="form-actions"><button type="button" className="secondary" onClick={onClose}>닫기</button></div>
 </dialog>
}
