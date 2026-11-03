import { Calculator, ClipboardList, GitCompareArrows, LayoutDashboard, Loader2, RotateCcw, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from './components/EmptyState'
import { FinanceDashboard, type FinanceTab } from './components/FinanceDashboard'
import { FinanceInputForm } from './components/FinanceInputForm'
import { ScenarioComparison } from './components/ScenarioComparison'
import { TaxGuide } from './components/TaxGuide'
import { SegmentedControl } from './components/ui/SegmentedControl'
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
        <header className="border-b border-line bg-card">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-wider text-brand-500">폐업 내비게이터</p>
              <h1 className="truncate text-lg font-bold text-ink sm:text-xl">재무·세금 시뮬레이터</h1>
            </div>
            {status === 'ready' && (
              <div className="flex items-center gap-2">
                <div className="w-28 sm:w-32">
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
                <button
                  type="button"
                  onClick={handleReset}
                  title="데이터 초기화"
                  aria-label="데이터 초기화"
                  className="rounded-lg p-2 text-ink-muted transition-colors hover:bg-surface hover:text-loss-600"
                >
                  <RotateCcw size={17} />
                </button>
              </div>
            )}
          </div>
        </header>
      )}

      {status === 'loading' && (
        <div className="flex justify-center py-24 text-ink-muted">
          <Loader2 className="animate-spin" />
        </div>
      )}

      {status === 'empty' && (
        <main className="px-4 sm:px-6">
          <EmptyState onStart={actions.start} />
        </main>
      )}

      {status === 'ready' && (
        <>
          <nav className="sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur" aria-label="재무 모듈 탭">
            <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 py-2 [scrollbar-width:none] sm:px-5">
              {TABS.map(({ id, label, icon: Icon }) => {
                const active = id === tab
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => navigate(id)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                      active ? 'bg-brand-600 text-white shadow-sm' : 'text-ink-soft hover:bg-card hover:text-ink'
                    }`}
                  >
                    <Icon size={16} />
                    {label}
                  </button>
                )
              })}
            </div>
          </nav>

          <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-7">
            {state.isDemo && (
              <p className="mb-4 rounded-xl border border-brand-100 bg-brand-50 px-4 py-2.5 text-xs text-brand-700">
                가상의 데모 데이터를 보고 있습니다. 재무정보 입력 탭에서 값을 바꾸면 즉시 반영됩니다.
              </p>
            )}
            {tab === 'dashboard' && <FinanceDashboard finance={finance} onNavigate={navigate} />}
            {tab === 'input' && <FinanceInputForm finance={finance} />}
            {tab === 'scenario' && <ScenarioComparison finance={finance} />}
            {tab === 'tax' && <TaxGuide finance={finance} />}

            <p className="mt-8 flex items-center justify-center gap-1.5 text-center text-[11px] text-ink-muted">
              <ShieldCheck size={12} /> 입력값은 이 브라우저에만 자동 저장됩니다 (localStorage).
            </p>
          </main>
        </>
      )}
    </div>
  )
}

export default FinancePage
