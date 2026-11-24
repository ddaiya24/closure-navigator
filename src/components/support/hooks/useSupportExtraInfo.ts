'use client'

import { useSyncExternalStore } from 'react'
import {
  EMPTY_EXTRA_INFO,
  clearExtraInfo,
  getExtraInfo,
  saveExtraInfo,
  subscribeExtraInfo,
  updateExtraInfo,
} from '@/lib/support/store/extraInfoStore'

/**
 * 지원제도 추가 질문 답을 React 컴포넌트에서 쓰는 훅.
 * 어느 컴포넌트에서 바꿔도 이 훅을 쓰는 모든 컴포넌트가 함께 갱신된다.
 * 서버 렌더링 중에는 빈 값을 돌려준다 (localStorage에 접근하지 않음).
 *
 * const { extraInfo, update } = useSupportExtraInfo()
 * update({ annualSales: 120_000_000 })
 */
export function useSupportExtraInfo() {
  const extraInfo = useSyncExternalStore(subscribeExtraInfo, getExtraInfo, () => EMPTY_EXTRA_INFO)
  return {
    /** 저장된 추가 질문 답. 아무것도 없으면 빈 객체 */
    extraInfo,
    save: saveExtraInfo,
    update: updateExtraInfo,
    clear: clearExtraInfo,
  }
}
