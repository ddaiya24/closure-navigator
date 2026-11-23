'use client'
import {useEffect,useId,useRef} from 'react'
import type {ReactNode} from 'react'
export function CalendarDialog({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null);const id=useId()
 useEffect(()=>{const node=ref.current;node?.showModal();return ()=>node?.close()},[])
 return <dialog ref={ref} className="schedule-dialog" aria-labelledby={id} onCancel={event=>{event.preventDefault();onClose()}}>
  <div className="dialog-heading"><h2 id={id}>{title}</h2><button type="button" className="icon" aria-label="닫기" onClick={onClose}>×</button></div>
  {children}
  <div className="form-actions"><button type="button" className="secondary" onClick={onClose}>닫기</button></div>
 </dialog>
}
