import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/**
 * 브라우저에서 화면을 이어받은 뒤(hydration) true, 서버에서 그릴 때는 false.
 * 서버에는 localStorage와 사용자 기기의 오늘 날짜가 없으므로, 이 값이 true가 되기 전에는
 * 저장값·오늘 날짜에 따라 달라지는 내용을 그리지 않는다 (hydration 불일치 방지).
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}
