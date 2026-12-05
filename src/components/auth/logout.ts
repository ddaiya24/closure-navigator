'use client'

import { clearAccountData, collectLocalChanges, pushChanges, readSyncMeta } from './accountStorage'
import { setAuthUser } from './authSession'

/**
 * 로그아웃 (2026-12-05): 아직 올리지 못한 값을 먼저 올리고, 세션을 끝낸 뒤 이 브라우저에서 계정 정보를 지운다.
 * 실패하면 오류를 던진다 (화면이 안내한다).
 */
export async function logout(): Promise<void> {
  const meta = readSyncMeta()
  if (meta) {
    const saved = await pushChanges(meta, collectLocalChanges(meta)).catch(() => false)
    if (!saved && !window.confirm('아직 계정에 저장하지 못한 정보가 있어요. 그래도 로그아웃할까요?')) {
      throw new Error('로그아웃을 취소했어요.')
    }
  }
  const response = await fetch('/api/auth/logout', { method: 'POST' })
  if (!response.ok) throw new Error('로그아웃하지 못했어요. 잠시 후 다시 시도해 주세요.')
  clearAccountData()
  setAuthUser(null)
}
