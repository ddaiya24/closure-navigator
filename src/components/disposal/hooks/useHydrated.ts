'use client'

import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/**
 * 브라우저에서 화면을 이어받은 뒤(hydration) true, 서버에서 그릴 때는 false. (로드맵의 useHydrated와 같은 방식)
 * 서버에는 localStorage가 없으므로, 이 값이 true가 된 뒤에 저장된 작업을 읽어 화면을 그린다.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}
