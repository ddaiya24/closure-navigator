'use client'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { CATEGORIES } from '@/lib/calendar/types'
import type { PersonalSchedule, ScheduleInput } from '@/lib/calendar/types'
import {useDialogExit} from '@/components/shared/motion'

interface Props { date:string; schedule?:PersonalSchedule; onSave:(input:ScheduleInput)=>Promise<void>; onClose:()=>void; exiting?:boolean }
export function ScheduleEditor({date,schedule,onSave,onClose,exiting=false}:Props){
  const dialog=useRef<HTMLDialogElement>(null);useDialogExit(dialog,exiting)
  const [input,setInput]=useState<ScheduleInput>({title:schedule?.title??'',date:schedule?.date??date,description:schedule?.description??'',category:schedule?.category??'admin',completed:schedule?.completed??false,is_important:schedule?.is_important??false})
  const [error,setError]=useState('');const [saving,setSaving]=useState(false)
  useEffect(()=>{const node=dialog.current;node?.showModal();return ()=>node?.close()},[])
  async function submit(event:FormEvent){event.preventDefault();setSaving(true);setError('');try{await onSave(input);onClose()}catch(cause){setError(cause instanceof Error?cause.message:'일정을 저장하지 못했습니다.')}finally{setSaving(false)}}
  return <dialog ref={dialog} className="editor motion-dialog" data-exiting={exiting?'true':undefined} aria-labelledby="calendar-editor-title" onCancel={event=>{event.preventDefault();if(!saving)onClose()}}>
    <form onSubmit={submit}>
      <div className="dialog-heading"><h2 id="calendar-editor-title">{schedule?'일정 수정':'새 일정 등록'}</h2><button type="button" className="icon" aria-label="닫기" disabled={saving} onClick={onClose}>×</button></div>
      <label>일정 제목<input name="title" required maxLength={100} value={input.title} onChange={event=>setInput({...input,title:event.target.value})} placeholder="어떤 일정을 준비하시나요?" /></label>
      <div className="form-row"><label>날짜<input type="date" name="date" required min="0001-01-01" max="9999-12-31" value={input.date} onChange={event=>setInput({...input,date:event.target.value})}/></label>
      <label>종류<select name="category" value={input.category} onChange={event=>setInput({...input,category:event.target.value as ScheduleInput['category']})}>{Object.entries(CATEGORIES).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label></div>
      <label>상세 내용<textarea name="description" rows={4} maxLength={2000} value={input.description} onChange={event=>setInput({...input,description:event.target.value})} placeholder="준비할 내용이나 메모를 남겨주세요"/></label>
      <label className="check-label important-label"><input name="is_important" type="checkbox" checked={input.is_important} onChange={event=>setInput({...input,is_important:event.target.checked})}/> 중요 일정</label>
      <label className="check-label"><input name="completed" type="checkbox" checked={input.completed} onChange={event=>setInput({...input,completed:event.target.checked})}/> 완료한 일정</label>
      <p className="form-error" role="alert">{error}</p>
      <div className="form-actions"><button type="button" className="secondary" disabled={saving} onClick={onClose}>취소</button><button type="submit" className="primary" disabled={saving}>{saving?'저장 중…':'저장하기'}</button></div>
    </form>
  </dialog>
}
