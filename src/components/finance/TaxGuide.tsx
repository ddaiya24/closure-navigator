import { ClipboardCheck, Scale } from 'lucide-react'
import type { FinanceController } from './hooks/useFinance'
import { TaxChecklist } from './TaxChecklist'
import { Card } from './ui/Card'
import { RevealGroup } from '@/components/shared/motion'

const TAX_TYPE_LABEL = { general: '일반과세자', simplified: '간이과세자', exempt: '면세사업자', unknown: '과세유형 모름' } as const

export function TaxGuide({ finance }: { finance: FinanceController }) {
  const { taxFilings, state, actions } = finance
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
    </RevealGroup>
  )
}
