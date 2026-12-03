'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { hasSavedData, loadDemoScenario } from '@/lib/shared/demo/loadDemoScenario'
import { ROUTES } from '@/lib/shared/routes'

/**
 * 랜딩 맨 아래 '가상 사례 불러오기' (2026-12-03, 발표용).
 * 가상 사례 '볕들카페'를 이 브라우저에 넣고 대시보드로 이동한다. 이미 입력한 정보가 있으면 덮어쓰기 전에 묻는다.
 */
export function DemoScenarioButton() {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function load() {
    if (busy) return
    if (hasSavedData() && !window.confirm('이 브라우저에 저장된 진단·로드맵·재무·일정 정보가 가상 사례로 바뀌어요. 계속할까요?')) return
    setBusy(true)
    setError('')
    try {
      await loadDemoScenario()
      router.push(ROUTES.dashboard)
    } catch {
      setError('가상 사례를 불러오지 못했어요. 브라우저 저장 공간을 확인한 뒤 다시 시도해 주세요.')
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={() => void load()}
        disabled={busy}
        className="app-focus rounded-[var(--radius-control)] border border-line-strong bg-card px-5 py-3 text-sm font-semibold text-ink transition-colors hover:border-brand-600 hover:text-brand-700 disabled:opacity-60"
      >
        {busy ? '불러오는 중…' : '가상 사례 불러오기'}
      </button>
      <p className="text-xs text-ink-muted">볕들카페(가상) — 모든 인물·가게·금액은 발표용으로 만든 가상 데이터예요</p>
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
