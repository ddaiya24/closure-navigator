/**
 * 체험 사용자 A·B (공통 로그인이 생기기 전 임시, 2026-12-03). 화면·서버·초기 데이터 스크립트가 같은 값을 쓴다.
 * - 로컬 체험 모드: 작성자 id는 'demo-a' · 'demo-b' 그대로
 * - DB 모드: users 테이블에서 같은 닉네임의 행을 찾아 쓴다 (없으면 아래 고정 id로 만든다)
 *   초기 데이터 스크립트 scripts/community/seed-demo-users.mjs도 같은 id·닉네임을 쓴다 — 바꾸면 함께 바꾼다
 */
export const DEMO_USERS = {
  'demo-a': { id: 'de000000-0000-4000-8000-00000000000a', name: '체험 사용자 A' },
  'demo-b': { id: 'de000000-0000-4000-8000-00000000000b', name: '체험 사용자 B' },
} as const

export type DemoKey = keyof typeof DEMO_USERS

/** 요청 헤더 이름 — 화면이 고른 체험 사용자를 서버에 알린다 */
export const DEMO_USER_HEADER = 'x-demo-user'

export function isDemoKey(value: unknown): value is DemoKey {
  return value === 'demo-a' || value === 'demo-b'
}
