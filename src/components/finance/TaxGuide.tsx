import { CalendarPlus, ChevronDown, ClipboardCheck, Scale } from 'lucide-react'
import type { FinanceController } from './hooks/useFinance'
import { TaxChecklist } from './TaxChecklist'
import { Card } from './ui/Card'
import { RevealGroup } from '@/components/shared/motion'

const TAX_TYPE_LABEL = { general: '일반과세자', simplified: '간이과세자', exempt: '면세사업자', unknown: '과세유형 모름' } as const

export function TaxGuide({ finance }: { finance: FinanceController }) {
  const { taxFilings, calendarEvents, state, actions } = finance
  const { profile, checklist } = state
  const doneCount = taxFilings.filter((f) => checklist[f.id]).length
  const progress = taxFilings.length ? doneCount / taxFilings.length : 0

  return (
    <RevealGroup className="space-y-5">
      <div className="grid gap-5 md:grid-cols-3">
        <Card className="md:col-span-2" icon={<ClipboardCheck size={18} />} title="내 폐업 세금 체크리스트">
          <p className="text-[13px] text-ink-soft">
            {profile.businessType === 'individual' ? '개인사업자' : '법인사업자'} · {TAX_TYPE_LABEL[profile.taxType]} · 직원{' '}
            {profile.hasEmployees === null ? '미선택' : profile.hasEmployees ? '있음' : '없음'} · 폐업 예정일{' '}
            {profile.closureDate ?? '미입력'}
          </p>
          <div className="mt-4 flex items-center gap-3">
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface">
              <div className="h-full rounded-full bg-gain-500 transition-[width] duration-500" style={{ width: `${progress * 100}%` }} />
            </div>
            <span className="tabular text-sm font-semibold text-ink">
              {doneCount}/{taxFilings.length}
            </span>
          </div>
        </Card>
        <Card icon={<Scale size={18} />} title="안내 원칙">
          <p className="text-xs leading-relaxed text-ink-soft">
            이 가이드는 기본 신고 항목과 법정기한만 안내하며 세율·세액·감면 요건은 계산하지 않아요. 개별 상황은 국세청(국번 없이 126)
            또는 세무 전문가와 확인해 주세요.
          </p>
        </Card>
      </div>

      <TaxChecklist filings={taxFilings} checklist={checklist} onToggle={actions.toggleChecklist} />

      <details className="group rounded-[var(--radius-card)] border border-line bg-card p-5">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-ink">
          <span className="flex items-center gap-2">
            <CalendarPlus size={16} className="text-brand-600" /> 캘린더 연동 데이터 미리보기
          </span>
          <ChevronDown size={16} className="text-ink-muted transition-transform group-open:rotate-180" />
        </summary>
        <p className="mt-2 text-xs text-ink-muted">캘린더 모듈에 전달되는 CalendarEvent[] 형식이에요. (날짜를 단정할 수 없는 일정은 date: null)</p>
        <pre className="mt-3 max-h-72 overflow-auto rounded-xl bg-brand-900 p-4 text-xs leading-relaxed text-brand-100">
          {JSON.stringify(calendarEvents, null, 2)}
        </pre>
      </details>
    </RevealGroup>
  )
}
