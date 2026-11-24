'use client'

import { useSyncExternalStore } from 'react'
import {
  EMPTY_CHECKLIST,
  getChecklist,
  subscribeChecklist,
  toggleSupportDocument,
} from '@/lib/support/store/checklistStore'

/** 준비 서류 체크 상태 (서버 렌더링 중에는 빈 값) */
export function useSupportChecklist() {
  const checklist = useSyncExternalStore(subscribeChecklist, getChecklist, () => EMPTY_CHECKLIST)
  return { checklist, toggle: toggleSupportDocument }
}
