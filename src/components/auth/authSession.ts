'use client'

import { useEffect, useSyncExternalStore } from 'react'
import type { AuthSession, AuthUser } from '@/lib/auth'

/**
 * 로그인 상태 (브라우저, 2026-12-05). 서버(/api/auth/session)에 한 번 물어보고 모든 화면이 같은 값을 쓴다.
 * 로그인·로그아웃하면 setAuthUser로 바로 바꾼다.
 * 'loading': 아직 묻는 중 (서버 HTML·첫 그림도 'loading')
 */
export type AuthState = { status: 'loading' } | { status: 'ready'; available: boolean; user: AuthUser | null }

const LOADING: AuthState = { status: 'loading' }
let state: AuthState = LOADING
let request: Promise<void> | null = null
const listeners = new Set<() => void>()

function set(next: AuthState) {
  state = next
  for (const listener of listeners) listener()
}

/** 서버에 다시 묻는다 (처음 한 번은 useAuthSession이 부른다) */
export function refreshAuthSession(): Promise<void> {
  request = fetch('/api/auth/session', { cache: 'no-store' })
    .then(async (response) => {
      const body = (await response.json()) as AuthSession & { error?: string }
      if (!response.ok) throw new Error(body.error)
      set({ status: 'ready', available: body.available, user: body.user })
    })
    .catch(() => {
      // 서버에 닿지 않으면 로그인하지 않은 것으로 다룬다 (화면은 브라우저 저장소만으로 동작)
      set({ status: 'ready', available: false, user: null })
    })
  return request
}

/** 로그인·회원가입·로그아웃 직후 */
export function setAuthUser(user: AuthUser | null) {
  set({ status: 'ready', available: true, user })
}

export function getAuthState(): AuthState {
  return state
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useAuthSession(): AuthState {
  const value = useSyncExternalStore(subscribe, getAuthState, () => LOADING)
  useEffect(() => {
    if (!request) void refreshAuthSession()
  }, [])
  return value
}
