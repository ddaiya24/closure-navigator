import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/**
 * 브라우저에서 화면을 이어받은 뒤(hydration) true, 서버에서 그릴 때는 false.
 * 서버에는 localStorage가 없어서 저장된 진단 정보를 '없음'으로 그리게 된다.
 * 이 값이 true가 되기 전에는 진단 폼·로드맵을 그리지 않아, 폼이 잠깐 보였다 사라지는 일을 막는다.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}
