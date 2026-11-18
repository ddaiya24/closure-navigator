'use client'

import { useSyncExternalStore } from 'react'
import { clearDiagnosis, getDiagnosis, saveDiagnosis, subscribeDiagnosis, updateDiagnosis } from '@/lib/shared/diagnosis/store'

/**
 * 진단 정보를 React 컴포넌트에서 쓰는 훅.
 * 어느 컴포넌트에서 저장·수정·삭제해도 이 훅을 쓰는 모든 컴포넌트가 함께 갱신된다.
 *
 * const { diagnosis, update } = useDiagnosis()
 * update({ employeeCount: 3 })
 */
export function useDiagnosis() {
  const diagnosis = useSyncExternalStore(subscribeDiagnosis, getDiagnosis, () => null)
  return {
    /** 저장된 진단 정보. 아직 없으면 null */
    diagnosis,
    save: saveDiagnosis,
    update: updateDiagnosis,
    clear: clearDiagnosis,
  }
}
