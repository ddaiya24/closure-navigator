'use client'

import { useEffect } from 'react'
import { collectLocalChanges, pushChanges, readSyncMeta, reconcileWithAccount } from './accountStorage'
import { useAuthSession } from './authSession'

/** 바뀐 값을 찾는 간격 (ms) */
const SYNC_INTERVAL = 2000

/**
 * 로그인한 동안 브라우저 저장값을 계정(Neon DB)에 맞춘다 (2026-12-05). 화면에는 아무것도 그리지 않는다.
 * AppShell이 모든 페이지에 한 번 그린다.
 * - 화면을 열면 서버와 한 번 맞추고, 그 뒤 2초마다 바뀐 값을 올린다
 * - 탭을 닫거나 다른 앱으로 갈 때도 바로 올린다
 */
export function AccountSync() {
  const auth = useAuthSession()
  const userId = auth.status === 'ready' ? (auth.user?.id ?? null) : null

  useEffect(() => {
    if (!userId) return
    let stopped = false
    let busy = false

    const flush = async (keepalive = false) => {
      if (busy || stopped) return
      const meta = readSyncMeta()
      if (!meta || meta.userId !== userId) return
      const changes = collectLocalChanges(meta)
      if (Object.keys(changes).length === 0) return
      busy = true
      try {
        await pushChanges(meta, changes, keepalive)
      } catch {
        // 네트워크 오류: 다음 차례에 다시 올린다
      } finally {
        busy = false
      }
    }

    busy = true
    reconcileWithAccount(userId)
      .catch(() => {})
      .finally(() => {
        busy = false
      })
    const timer = window.setInterval(() => void flush(), SYNC_INTERVAL)
    const onHide = () => {
      if (document.visibilityState === 'hidden') void flush(true)
    }
    const onPageHide = () => void flush(true)
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      stopped = true
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', onPageHide)
    }
  }, [userId])

  return null
}
