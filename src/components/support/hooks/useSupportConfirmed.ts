'use client'

import { useSyncExternalStore } from 'react'
import {
  EMPTY_CONFIRMED,
  getConfirmed,
  setSupportConfirmed,
  subscribeConfirmed,
} from '@/lib/support/store/confirmedStore'

/** 사용자가 확정한 지원제도 id 목록 (서버 렌더링 중에는 빈 값) */
export function useSupportConfirmed() {
  const confirmed = useSyncExternalStore(subscribeConfirmed, getConfirmed, () => EMPTY_CONFIRMED)
  return { confirmed, setConfirmed: setSupportConfirmed }
}
