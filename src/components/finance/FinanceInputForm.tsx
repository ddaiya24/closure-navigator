import type { ReactNode } from 'react'
import { Building2, Info, Link2, ReceiptText, Wallet } from 'lucide-react'
import { ASSET_FIELDS, EXPENSE_FIELDS, isFieldApplicable } from '@/lib/finance/data/financeFields'
import type { FinanceController } from './hooks/useFinance'
import type { BusinessType, TaxType } from '@/lib/finance/types/finance'
import { formatMoney } from '@/lib/finance/utils/format'
import { summarizeDisposal } from '@/lib/finance/utils/integrationCalculator'
import { CashFlowScheduleCard } from './CashFlowScheduleCard'
import { DepositSettlementField } from './DepositSettlementField'
import { IntegrationPanel } from './IntegrationPanel'
import { LoanSettlementSection } from './LoanSettlementSection'
import { Badge } from './ui/Badge'
import { Card } from './ui/Card'
import { Money } from './ui/Money'
import { MoneyInputField } from './ui/MoneyInputField'
import { SegmentedControl } from './ui/SegmentedControl'
import { RevealGroup } from '@/components/shared/motion'

const BUSINESS_TYPES: { value: BusinessType; label: string }[] = [
  { value: 'individual', label: '개인사업자' },
  { value: 'corporation', label: '법인사업자' },
]

const TAX_TYPES: { value: TaxType; label: string }[] = [
  { value: 'general', label: '일반과세자' },
  { value: 'simplified', label: '간이과세자' },
  { value: 'exempt', label: '면세사업자' },
  { value: 'unknown', label: '모름' },
]

const YES_NO = [
  { value: 'yes' as const, label: '있음' },
  { value: 'no' as const, label: '없음' },
]
const LEASED = [
  { value: 'yes' as const, label: '임대' },
  { value: 'no' as const, label: '자가·기타' },
]

const toYesNo = (v: boolean | null) => (v === null ? null : v ? 'yes' : 'no')

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-[13px] font-medium text-ink-soft">{label}</p>
      {children}
    </div>
  )
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <p className="flex gap-2 rounded-xl bg-caution-50 p-3 text-xs leading-relaxed text-caution-700">
      <Info size={14} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </p>
  )
}

export function FinanceInputForm({ finance }: { finance: FinanceController }) {
  const { state, summary, integrations, actions } = finance
  const { profile, inputs, displayUnit: unit } = state

  // 보증금 공제와 겹치는 지출 항목 안내 (입력값은 그대로 두고 계산에서만 제외)
  const overlapHint = (key: string) => {
    const o = summary.depositSettlement?.overlaps.find((x) => x.expenseKey === key)
    if (!o) return undefined
    if (o.decision === 'separateCash') return '보증금 공제와 별개로 현금 지급하는 비용으로 확인했어요.'
    return `보증금에서 공제되는 ${formatMoney(o.excludedFromExpense, unit)}은 중복 차감되지 않도록 계산에서 제외해요${o.decision === null ? ' — 보증금 정산에서 확인해 주세요' : ''}.`
  }

  const hiddenNotes: string[] = []
  if (profile.hasEmployees === false) hiddenNotes.push('직원 정산')
  if (profile.isLeased === false) hiddenNotes.push('임대보증금·임대료')

  return (
    <RevealGroup className="space-y-5">
      <Card icon={<Building2 size={18} />} title="사업장 기본정보" subtitle="선택한 정보에 따라 입력 항목과 세금 안내가 달라져요.">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Field label="사업자 유형">
            <SegmentedControl ariaLabel="사업자 유형" value={profile.businessType} options={BUSINESS_TYPES} onChange={(v) => actions.setProfile({ businessType: v })} />
          </Field>
          <Field label="과세 유형">
            <SegmentedControl ariaLabel="과세 유형" value={profile.taxType} options={TAX_TYPES} onChange={(v) => actions.setProfile({ taxType: v })} />
          </Field>
          <Field label="업종">
            <input
              type="text"
              value={profile.industry}
              maxLength={40}
              placeholder="예: 카페, 음식점, 소매업"
              onChange={(e) => actions.setProfile({ industry: e.target.value })}
              className="h-11 w-full rounded-xl border border-line bg-card px-3.5 text-[15px] text-ink outline-none placeholder:text-sm placeholder:text-ink-muted focus:border-brand-500"
            />
          </Field>
          <Field label="폐업 예정일">
            <input
              type="date"
              value={profile.closureDate ?? ''}
              min="2000-01-01"
              max="2100-12-31"
              onChange={(e) => actions.setProfile({ closureDate: e.target.value || null })}
              className="h-11 w-full rounded-xl border border-line bg-card px-3.5 text-[15px] text-ink outline-none focus:border-brand-500"
            />
          </Field>
          <Field label="직원 유무">
            <SegmentedControl ariaLabel="직원 유무" value={toYesNo(profile.hasEmployees)} options={YES_NO} onChange={(v) => actions.setProfile({ hasEmployees: v === 'yes' })} />
          </Field>
          <Field label="사업장 형태">
            <SegmentedControl ariaLabel="임대사업장 여부" value={toYesNo(profile.isLeased)} options={LEASED} onChange={(v) => actions.setProfile({ isLeased: v === 'yes' })} />
          </Field>
        </div>
        <div className="mt-4 space-y-2">
          {profile.businessType === 'corporation' && (
            <Notice>법인사업자는 해산·청산 절차와 세무 규칙이 달라요. 재무 계산은 가능하지만 세금 안내는 별도 검토 대상으로 표시돼요.</Notice>
          )}
          {profile.taxType === 'exempt' && <Notice>면세사업자는 부가가치세 규칙이 다르게 적용되어 세금 가이드에서 별도 검토로 안내해요.</Notice>}
          {profile.taxType === 'unknown' && <Notice>과세 유형은 사업자등록증 또는 홈택스에서 확인할 수 있어요.</Notice>}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card
          icon={<Wallet size={18} className="text-gain-600" />}
          title="회수·보유 자금"
          subtitle="모르는 금액은 '미확정'으로 표시해 주세요. 빈칸(미입력)과 0원은 다르게 계산돼요."
          action={<Money value={summary.totalAssets} unit={unit} className="text-sm font-semibold text-gain-600" />}
        >
          <div className="space-y-4">
            {ASSET_FIELDS.filter((f) => isFieldApplicable(f.key, profile)).map((f) =>
              f.key === 'equipmentSale' ? (
                <EquipmentField key={f.key} finance={finance} />
              ) : f.key === 'depositReturn' ? (
                <DepositSettlementField key={f.key} finance={finance} label={f.label} hint={f.hint} />
              ) : (
                <MoneyInputField key={f.key} label={f.label} hint={f.hint} tone="gain" value={inputs.assets[f.key]} onChange={(v) => actions.setAsset(f.key, v)} />
              ),
            )}
          </div>
        </Card>

        <Card
          icon={<ReceiptText size={18} className="text-loss-600" />}
          title="폐업 지출 및 채무"
          subtitle="폐업 시점에 현금으로 나갈 금액을 입력해 주세요."
          action={<Money value={summary.totalExpenses} unit={unit} className="text-sm font-semibold text-loss-600" />}
        >
          <div className="space-y-4">
            {EXPENSE_FIELDS.filter((f) => isFieldApplicable(f.key, profile)).map((f) =>
              f.key === 'loanRepayment' && summary.loanSettlement ? (
                <LoanRepaymentLinked key={f.key} finance={finance} label={f.label} />
              ) : (
                <MoneyInputField key={f.key} label={f.label} hint={overlapHint(f.key) ?? f.hint} tone="loss" value={inputs.expenses[f.key]} onChange={(v) => actions.setExpense(f.key, v)} />
              ),
            )}
            {hiddenNotes.length > 0 && (
              <p className="text-xs text-ink-muted">사업장 정보에 따라 {hiddenNotes.join(', ')} 항목은 숨겨졌으며 계산에서 제외돼요.</p>
            )}
          </div>
        </Card>
      </div>

      <LoanSettlementSection finance={finance} />

      <CashFlowScheduleCard finance={finance} />

      <IntegrationPanel finance={finance} />

      {integrations.disposalItems.length > 0 && inputs.equipmentSource === 'manual' && (
        <p className="text-center text-xs text-ink-muted">
          사진 인식 물품 합계는 {formatMoney(summarizeDisposal(integrations.disposalItems).total, unit)}이에요. 집기 처분 수익 항목에서 '사진 인식 연동'을 선택하면 반영돼요.
        </p>
      )}
    </RevealGroup>
  )
}

function EquipmentField({ finance }: { finance: FinanceController }) {
  const { state, integrations, actions } = finance
  const { inputs, displayUnit: unit } = state
  const disposal = summarizeDisposal(integrations.disposalItems)

  return (
    <div className="rounded-2xl border border-dashed border-line p-3 sm:p-4">
      <div className="mb-3">
        <SegmentedControl
          size="sm"
          ariaLabel="집기 처분 수익 입력 방식"
          value={inputs.equipmentSource}
          options={[
            { value: 'manual', label: '직접 입력' },
            { value: 'photo', label: '사진 인식 연동' },
          ]}
          onChange={actions.setEquipmentSource}
        />
      </div>
      {inputs.equipmentSource === 'manual' ? (
        <MoneyInputField
          label="집기·시설 처분 예상 수익"
          tone="gain"
          value={inputs.assets.equipmentSale}
          onChange={(v) => actions.setAsset('equipmentSale', v)}
        />
      ) : (
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-ink-soft">집기·시설 처분 수익 (사진 인식 결과)</p>
          {integrations.disposalItems.length === 0 ? (
            <p className="rounded-xl bg-surface p-3 text-xs text-ink-muted">
              아직 연동된 물품이 없어요. 아래 '팀 모듈 연동 데이터'에서 샘플을 불러오거나 사진 인식 기능을 이용해 주세요.
            </p>
          ) : (
            <div className="flex items-center justify-between rounded-xl bg-gain-50 px-3.5 py-3">
              <span className="text-xs text-gain-700">
                물품 {disposal.soldCount + disposal.pendingCount}건 (판매 완료 {disposal.soldCount}건)
              </span>
              <Money value={disposal.total} unit={unit} className="text-[15px] font-semibold text-gain-700" />
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** 대출 정산 상세 계산을 쓰는 동안 '폐업 시 상환할 대출 금액'은 대출 목록 합계로 대체된다 (기존 입력값은 보존) */
function LoanRepaymentLinked({ finance, label }: { finance: FinanceController; label: string }) {
  const { summary, state } = finance
  const loan = summary.loanSettlement!
  const unit = state.displayUnit
  const legacy = state.inputs.expenses.loanRepayment
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <p className="text-[13px] font-medium text-ink-soft">{label}</p>
        <Badge tone="brand" icon={<Link2 size={11} />}>
          대출 정산 연동
        </Badge>
      </div>
      <div className="tabular space-y-1 rounded-xl bg-surface px-3.5 py-3 text-[13px]">
        <p className="flex justify-between gap-2 text-ink-soft">
          <span>원금 상환</span>
          <Money value={loan.totalRepayPrincipal} unit={unit} className="text-ink" />
        </p>
        <p className="flex justify-between gap-2 text-ink-soft">
          <span>이자·중도상환수수료</span>
          <Money value={loan.totalInterestAndFees} unit={unit} className="text-ink" />
        </p>
        <p className="flex justify-between gap-2 border-t border-line pt-1 font-semibold text-loss-600">
          <span>대출 관련 현금 지출</span>
          <Money value={loan.totalCashOutflow} unit={unit} />
        </p>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
        아래 &lsquo;대출 정산&rsquo;에서 대출별로 수정해요.
        {legacy !== null && ` 기존 입력값(${legacy === 'unknown' ? '미확정' : formatMoney(legacy, unit)})은 보존되며, 이중 차감되지 않도록 계산에는 쓰지 않아요.`}
      </p>
    </div>
  )
}
