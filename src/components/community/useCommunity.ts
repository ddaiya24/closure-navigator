'use client'

import { useEffect, useState } from 'react'
import { useAuthSession } from '@/components/auth/authSession'
import { DEMO_USERS, isDemoKey } from '@/lib/community/demoUsers'
import { createApiStore, fetchCommunitySession } from '@/lib/community/store/apiStore'
import { localStore } from '@/lib/community/store/localStore'
import type { Actor, CommunitySession } from '@/lib/community/store/types'

const apiStore = createApiStore()

export function useCommunity() {
  const [identity, setIdentity] = useState('visitor')
  const [revision, setRevision] = useState(0)
  const [storageWarning, setStorageWarning] = useState('')
  const [session, setSession] = useState<CommunitySession | null>(null)
  const [sessionError, setSessionError] = useState('')
  const auth = useAuthSession()
  const account = auth.status === 'ready' ? auth.user : null
  const accountId = account?.id
  const mode = session?.mode ?? null
  const localDemo = process.env.NODE_ENV === 'development' && mode === 'local'

  useEffect(() => {
    if (!localDemo) return
    try {
      const saved = sessionStorage.getItem('community-preview-identity')
      if (isDemoKey(saved)) setIdentity(saved)
    } catch {}
  }, [localDemo])

  useEffect(() => {
    let active = true
    fetchCommunitySession().then(value => {
      if (!active) return
      setSessionError('')
      setSession(value)
    }).catch(cause => {
      if (!active) return
      setSession(null)
      setSessionError(cause instanceof Error ? cause.message : '커뮤니티에 연결하지 못했어요. 잠시 후 새로고침해 주세요.')
    })
    return () => { active = false }
  }, [accountId])

  const store = mode === 'db' ? apiStore : mode === 'local' ? localStore : null
  useEffect(() => {
    if (!store) return
    setStorageWarning(store.storageWarning())
    return store.subscribe(() => {
      setRevision(value => value + 1)
      setStorageWarning(store.storageWarning())
    })
  }, [store])

  function changeIdentity(value: string) {
    setIdentity(value)
    try { sessionStorage.setItem('community-preview-identity', value) } catch {}
  }

  const signedIn = session?.mode === 'db' && session.account && session.user?.id === accountId
    ? session.user
    : null
  const user: Actor | null = signedIn ?? (localDemo && isDemoKey(identity)
    ? { id: identity, name: DEMO_USERS[identity].name }
    : null)

  return {
    store, mode, sessionError, user, storageWarning, localDemo,
    identity, setIdentity: changeIdentity, revision, accountName: signedIn?.name ?? null,
  }
}
