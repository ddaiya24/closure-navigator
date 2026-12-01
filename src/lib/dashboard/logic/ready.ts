/**
 * 대시보드 데이터가 모두 준비됐는지 (순수 함수, 2026-12-01).
 * 대시보드 데이터는 모두 브라우저 저장소에 있어서, 서버 렌더링 단계와 화면을 이어받기 전에는 알 수 없다.
 * 브라우저에서 화면을 이어받았고(hydrated), 비동기로 읽는 값이 모두 'loading'이 아니면 준비된 것이다.
 * 준비되기 전에는 스켈레톤을 보여 주고, 준비된 뒤에 실제 카드와 등장 애니메이션을 시작한다.
 */
export const LOADING = 'loading' as const

export function isDashboardReady(hydrated: boolean, sources: readonly unknown[]): boolean {
  return hydrated && sources.every((source) => source !== LOADING)
}
