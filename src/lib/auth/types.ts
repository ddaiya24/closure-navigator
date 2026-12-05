/** 로그인한 사용자 (화면에 보여도 되는 값만) */
export interface AuthUser {
  /** users.id (uuid) */
  id: string
  /** 로그인 아이디 (소문자) */
  loginId: string
}

/** GET /api/auth/session */
export interface AuthSession {
  /** 서버에 DATABASE_URL이 있어 로그인을 쓸 수 있는지 */
  available: boolean
  user: AuthUser | null
}

/** 계정에 저장된 값: 키 → localStorage에 넣을 문자열 */
export type AccountData = Record<string, string>
