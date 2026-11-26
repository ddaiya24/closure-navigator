'use client'

import { createContext, useContext } from 'react'

interface HeroEntranceState {
  /** 등장 애니메이션을 건너뛰었는지 (이미 봄 / 개발 모드 ?previewScene) */
  skipped: boolean
  /** 등장이 끝났을 때 HeroPhone이 부른다: 같은 탭에서 다시 보지 않게 기록 */
  markSeen: () => void
}

export const HeroEntranceContext = createContext<HeroEntranceState>({ skipped: false, markSeen: () => {} })

export function useHeroEntrance() {
  return useContext(HeroEntranceContext)
}
