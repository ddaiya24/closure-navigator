import 'server-only'
import { getSessionUser } from '@/lib/auth/server/session'
import type { User } from '../types'

export async function getCurrentUser(): Promise<User | null> {
  const account = await getSessionUser()
  return account ? { id: account.id, name: account.loginId } : null
}
