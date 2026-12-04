/**
 * 로그인 화면 공개 API (2026-12-05).
 * import { LoginPage, useAuthSession, logout } from '@/components/auth'
 * 계산·규칙만 필요하면 '@/lib/auth'를 쓴다.
 */
export { LoginPage } from './LoginPage'
export { AccountSync } from './AccountSync'
export { useAuthSession, refreshAuthSession, setAuthUser, type AuthState } from './authSession'
export { logout } from './logout'
