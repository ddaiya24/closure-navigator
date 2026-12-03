'use client'

import { Calculator, ClipboardList, GitCompareArrows, LayoutDashboard, Loader2, RotateCcw, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { PageHero } from '@/components/shared/PageHero'
import { useSlidingIndicator } from '@/components/shared/motion'
import { EmptyState } from './EmptyState'
import { FinanceDashboard, type FinanceTab } from './FinanceDashboard'
import { FinanceInputForm } from './FinanceInputForm'
import { ScenarioComparison } from './ScenarioComparison'
import { TaxGuide } from './TaxGuide'
import { SegmentedControl } from './ui/SegmentedControl'
import { useFinance, type UseFinanceOptions } from './hooks/useFinance'

const TABS: { id: FinanceTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: '재무 대시보드', icon: LayoutDashboard },
  { id: 'input', label: '재무정보 입력', icon: Calculator },
  { id: 'scenario', label: '시나리오 비교', icon: GitCompareArrows },
  { id: 'tax', label: '세금 신고 가이드', icon: ClipboardList },
]

export type FinancePageProps = UseFinanceOptions & {
  /** 팀 앱에 통합할 때 상단 헤더를 숨기려면 false */
  showHeader?: boolean
}

/**
 * 폐업 재무·세금 시뮬레이터 모듈 진입점.
 * 팀 앱에서는 <FinancePage disposalItems={...} subsidies={...} onCalendarEventsChange={...} /> 형태로 사용한다.
 */
export function FinancePage({ showHeader = true, ...options }: FinancePageProps) {
  const finance = useFinance(options)
  const [tab, setTab] = useState<FinanceTab>('dashboard')
  const { status, state, actions } = finance
  const tabsRef = useSlidingIndicator<HTMLDivElement>([tab, status])

  // 주소에 ?tab=tax처럼 탭이 있으면 그 탭을 연다 (로드맵의 '세금 신고 가이드로 이동' 버튼, 2026-11-25)
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get('tab')
    const found = TABS.find((t) => t.id === wanted)
    // 브라우저 주소는 화면을 이어받은 뒤에만 읽을 수 있어 effect에서 한 번 맞춘다
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (found) setTab(found.id)
  }, [])

  const navigate = (next: FinanceTab) => {
    setTab(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleReset = () => {
    if (window.confirm('브라우저에 저장된 재무·세금 데이터를 모두 삭제할까요?')) {
      void actions.reset()
      setTab('dashboard')
    }
  }

  return (
    <div className="min-h-screen bg-surface">
      {showHeader && (
        <PageHero
          feature="finance"
          eyebrow="재무·세금 시뮬레이터"
          title="폐업하면 실제로 얼마가 남을까요?"
          lead="회수할 자금과 갚아야 할 돈, 폐업 비용과 세금 신고 일정을 한 화면에서 정리해요"
          actions={
            status === 'ready' && (
              <>
                <div className="w-28 rounded-lg bg-white sm:w-32">
                  <SegmentedControl
                    size="sm"
                    ariaLabel="금액 표시 단위"
                    value={state.displayUnit}
                    onChange={actions.setDisplayUnit}
                    options={[
                      { value: 'won', label: '원' },
                      { value: 'manwon', label: '만원' },
                    ]}
                  />
                </div>
                <button type="button" onClick={handleReset} className="hero-button hero-button--ghost">
                  <RotateCcw size={16} strokeWidth={1.75} aria-hidden="true" />
                  데이터 초기화
                </button>
              </>
            )
          }
        />
      )}
      {status === 'loading' && (
        <div className="flex justify-center py-24 text-ink-muted">
          <Loader2 className="animate-spin" />
        </div>
      )}

      {status === 'empty' && (
        <main className="mx-auto max-w-[1120px] px-6">
          <EmptyState onStart={actions.start} />
        </main>
      )}

      {status === 'ready' && (
        <>
          <nav className="sticky top-0 z-20 border-b border-line bg-card" aria-label="재무 모듈 탭">
            <div ref={tabsRef} className="relative mx-auto flex max-w-[1120px] gap-8 overflow-x-auto px-6 [scrollbar-width:none]">
              {/* 선택 밑줄: 탭을 바꾸면 0.25초 동안 미끄러진다 (2026-12-03) */}
              <span className="motion-indicator motion-indicator--underline bg-brand-600" aria-hidden="true" />
              {TABS.map(({ id, label, icon: Icon }) => {
                const active = id === tab
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => navigate(id)}
                    aria-current={active ? 'page' : undefined}
                    data-indicator-active={active ? 'true' : undefined}
                    className={`app-focus flex h-12 shrink-0 items-center gap-1.5 border-b-2 text-sm font-medium transition-colors ${
                      active
                        ? 'border-brand-600 text-brand-600 [[data-indicator=ready]_&]:border-transparent'
                        : 'border-transparent text-ink-soft hover:text-brand-600'
                    }`}
                  >
                    <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
                    {label}
                  </button>
                )
              })}
            </div>
          </nav>

          <main className="mx-auto max-w-[1120px] px-6 py-8 md:py-10">
            {state.isDemo && (
              <p className="mb-6 rounded-[var(--radius-box)] bg-warn-soft px-4 py-3 text-sm text-warn">
                가상의 데모 데이터를 보고 있어요. 재무정보 입력 탭에서 값을 바꾸면 즉시 반영돼요.
              </p>
            )}
            {tab === 'dashboard' && <FinanceDashboard finance={finance} onNavigate={navigate} />}
            {tab === 'input' && <FinanceInputForm finance={finance} />}
            {tab === 'scenario' && <ScenarioComparison finance={finance} />}
            {tab === 'tax' && <TaxGuide finance={finance} />}

            <p className="mt-8 flex items-center justify-center gap-1.5 text-center text-xs text-ink-muted">
              <ShieldCheck size={12} /> 입력값은 이 브라우저에만 자동 저장돼요 (localStorage).
            </p>
          </main>
        </>
      )}
    </div>
  )
}

export default FinancePage
