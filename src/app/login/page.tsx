import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { LoginPage } from '@/components/auth'
import { getSessionUser } from '@/lib/auth/server/session'
import { ROUTES } from '@/lib/shared/routes'

export const metadata: Metadata = {
  title: '로그인 · Feather Close',
}

/** /login — 이미 로그인했으면 대시보드로 보낸다 (2026-12-05) */
export default async function Page() {
  const user = await getSessionUser().catch(() => null)
  if (user) redirect(ROUTES.dashboard)
  return <LoginPage />
}
