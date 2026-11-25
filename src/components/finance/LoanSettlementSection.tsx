'use client'

import { AlertTriangle, Info, Landmark, Plus, Trash2 } from 'lucide-react'
import { useMemo } from 'react'
import type { FinanceController } from './hooks/useFinance'
import { REMAINING_LOAN_FIELD } from '@/lib/finance/data/financeFields'
import type { DisplayUnit, MoneyInput } from '@/lib/finance/types/finance'
import type { LoanEntry, LoanResult } from '@/lib/finance/types/loan'
import { formatMoney } from '@/lib/finance/utils/format'
import {
  calculateLoanSettlement,
  createEmptyLoanSettlement,
  createLoanEntry,
  LOAN_CONDITIONS,
  LOAN_ISSUE_MESSAGES,
  LOAN_KINDS,
  LOAN_NAME_MAX_LENGTH,
  loanLabel,
  MAX_LOANS,
} from '@/lib/finance/utils/loanSettlement'
import { Badge } from './ui/Badge'
import { Card } from './ui/Card'
import { Money } from './ui/Money'
import { MoneyInputField } from './ui/MoneyInputField'
import { SegmentedControl } from './ui/SegmentedControl'

export const LOAN_NOTICE =
  '폐업한다고 모든 대출이 자동으로 즉시 상환되는 것은 아닙니다. 실제 상환기한과 조건은 대출계약 및 금융기관에 확인해야 합니다.'

const newLoanId = () => `loan-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`

const hasAnyValue = (l: LoanEntry) =>
  l.name.trim() !== '' ||
  [l.principalBalance, l.repayPrincipal, l.interest, l.fees].some((v) => v !== null) ||
  l.repayDate !== null ||
  !!l.costDate

/** '폐업 후 남는 채무' 카드를 확장한 대출 정산 영역 */
export function LoanSettlementSection({ finance }: { finance: FinanceController }) {
  const { state, actions } = finance
  const { inputs, displayUnit: unit } = state
  const settlement = inputs.loanSettlement ?? createEmptyLoanSettlement()
  // 대출이 0건이어도 입력 화면에서는 합계를 보여준다 (실제 계산 반영은 1건 이상일 때)
  const result = useMemo(() => calculateLoanSettlement(settlement.loans), [settlement.loans])
  const detailed = settlement.mode === 'detailed'

  const updateLoan = (id: string, patch: Partial<LoanEntry>) =>
    actions.setLoanSettlement((cur) => ({ ...cur, loans: cur.loans.map((l) => (l.id === id ? { ...l, ...patch } : l)) }))

  const addLoan = () =>
    actions.setLoanSettlement((cur) =>
      cur.loans.length >= MAX_LOANS ? cur : { ...cur, loans: [...cur.loans, createLoanEntry(newLoanId())] },
    )

  const removeLoan = (loan: LoanEntry, index: number) => {
    if (hasAnyValue(loan) && !window.confirm(`'${loanLabel(loan, index)}' 대출 정보를 삭제할까요?`)) return
    actions.setLoanSettlement((cur) => ({ ...cur, loans: cur.loans.filter((l) => l.id !== loan.id) }))
  }

  return (
    <Card
      icon={<Landmark size={18} />}
      title="대출 정산 및 남는 채무"
      subtitle="폐업 시 상환할 원금·이자·수수료와 폐업 후에도 남는 원금을 구분해 관리합니다. 남는 원금은 잔여 현금 계산과 별도입니다."
    >
      <div className="mb-4 max-w-md">
        <SegmentedControl
          size="sm"
          ariaLabel="대출 입력 방식"
          value={settlement.mode}
          options={[
            { value: 'simple', label: '직접 입력' },
            { value: 'detailed', label: '대출 정산 상세 계산' },
          ]}
          // 전환만으로는 계산이 바뀌지 않는다: 대출을 1건 이상 등록해야 상세 계산 결과가 기존 값을 대신한다
          onChange={(mode) => actions.setLoanSettlement((cur) => ({ ...cur, mode }))}
        />
      </div>

      {!detailed ? (
        <div className="max-w-xl">
          <MoneyInputField
            label={REMAINING_LOAN_FIELD.label}
            hint={REMAINING_LOAN_FIELD.hint}
            value={inputs.remainingLoan}
            onChange={actions.setRemainingLoan}
          />
          <p className="mt-2 text-xs text-ink-muted">폐업 시 상환할 대출 금액은 위 &lsquo;폐업 지출 및 채무&rsquo;에 입력합니다.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="flex gap-2 rounded-xl bg-caution-50 p-3 text-xs leading-relaxed text-caution-700">
            <Info size={14} className="mt-0.5 shrink-0" />
            <span>
              {LOAN_NOTICE} 대출 종류만으로 상환기한이나 일시상환 여부를 판단하지 않습니다.
            </span>
          </p>

          <LoanSummary result={result} unit={unit} />
          <LegacyLoanValues loanRepayment={inputs.expenses.loanRepayment} remainingLoan={inputs.remainingLoan} unit={unit} active={settlement.loans.length > 0} />

          {settlement.loans.length === 0 && (
            <p className="rounded-xl bg-surface p-4 text-center text-[13px] text-ink-muted">
              등록된 대출이 없습니다. &lsquo;대출 추가&rsquo;를 눌러 대출별로 입력하세요.
            </p>
          )}

          {settlement.loans.length > 0 && (
            <div className="grid gap-4 lg:grid-cols-2">
              {settlement.loans.map((loan, i) => (
                <LoanCard
                  key={loan.id}
                  loan={loan}
                  index={i}
                  result={result.loans[i]}
                  unit={unit}
                  onChange={(patch) => updateLoan(loan.id, patch)}
                  onDelete={() => removeLoan(loan, i)}
                />
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={addLoan}
            disabled={settlement.loans.length >= MAX_LOANS}
            className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-brand-200 text-sm font-medium text-brand-600 transition-colors hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={16} /> 대출 추가
            {settlement.loans.length >= MAX_LOANS && <span className="text-xs text-ink-muted">(최대 {MAX_LOANS}건)</span>}
          </button>
        </div>
      )}
    </Card>
  )
}

/** ① 현재 총 원금 잔액 ② 폐업 시 대출 관련 현금 지출 ③ 폐업 후 남는 원금 */
function LoanSummary({ result, unit }: { result: ReturnType<typeof calculateLoanSettlement>; unit: DisplayUnit }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-xl bg-brand-50 px-4 py-3">
        <p className="text-xs font-medium text-brand-700">① 현재 총 대출 원금 잔액</p>
        <Money value={result.totalBalance} unit={unit} className="mt-1 block text-xl font-semibold text-brand-700" />
        <p className="mt-0.5 text-[11px] text-brand-700/80">대출 {result.loans.length}건 합계</p>
      </div>
      <div className="rounded-xl bg-loss-50 px-4 py-3">
        <p className="text-xs font-medium text-loss-700">② 폐업 시 대출 관련 현금 지출</p>
        <Money value={result.totalCashOutflow} unit={unit} className="mt-1 block text-xl font-semibold text-loss-700" />
        <p className="tabular mt-0.5 text-[11px] text-loss-700/80">
          원금 {formatMoney(result.totalRepayPrincipal, unit)} + 이자·수수료 {formatMoney(result.totalInterestAndFees, unit)}
        </p>
      </div>
      <div className="rounded-xl bg-surface px-4 py-3">
        <p className="text-xs font-medium text-ink-soft">③ 폐업 후 남는 대출 원금</p>
        <Money value={result.totalRemainingPrincipal} unit={unit} className="mt-1 block text-xl font-semibold text-ink" />
        <p className="mt-0.5 text-[11px] text-ink-muted">잔여 현금 계산에 미포함 · 별도 채무</p>
      </div>
      {(result.errorCount > 0 || result.incompleteCount > 0) && (
        <p className="flex gap-1.5 text-xs text-caution-700 sm:col-span-3">
          <AlertTriangle size={13} className="mt-0.5 shrink-0" />
          {result.errorCount > 0 && `입력 오류 ${result.errorCount}건은 합계에서 제외했습니다. `}
          {result.incompleteCount > 0 && `미입력·미확정 금액이 있는 대출 ${result.incompleteCount}건은 일부 금액이 합계에 빠져 있습니다.`}
        </p>
      )}
    </div>
  )
}

/** 기존 단일 입력값은 지우거나 변환하지 않고 참고용으로 보여준다 */
function LegacyLoanValues({
  loanRepayment,
  remainingLoan,
  unit,
  active,
}: {
  loanRepayment: MoneyInput
  remainingLoan: MoneyInput
  unit: DisplayUnit
  active: boolean
}) {
  if (loanRepayment === null && remainingLoan === null) return null
  const show = (v: MoneyInput) => (v === null ? '미입력' : v === 'unknown' ? '미확정' : formatMoney(v, unit))
  return (
    <div className="rounded-xl border border-line bg-surface p-3 text-xs leading-relaxed text-ink-soft">
      <p className="font-semibold text-ink">기존 입력값 (보존됨)</p>
      <p className="tabular mt-1">
        폐업 시 상환할 대출 금액 <strong>{show(loanRepayment)}</strong> · 폐업 후 남는 대출 잔액 <strong>{show(remainingLoan)}</strong>
      </p>
      <p className="mt-1 text-ink-muted">
        {active
          ? '대출을 등록해 지금은 아래 대출 목록 합계로 계산하며, 같은 비용이 두 번 빠지지 않도록 기존 값은 계산에 쓰지 않습니다.'
          : '등록된 대출이 없어 지금은 기존 값으로 계산 중입니다.'}{' '}
        기존 값을 대출 원금으로 자동 변환하지 않으니 대출계약서·금융기관 자료를 확인해 직접 입력하세요. &lsquo;직접 입력&rsquo;으로 되돌리면 기존 값으로 다시
        계산합니다.
      </p>
    </div>
  )
}

function SummaryValue({ value, unit, fallback, tone = 'text-ink' }: { value: number | null; unit: DisplayUnit; fallback: string; tone?: string }) {
  return value === null ? (
    <span className="text-[11px] font-normal text-ink-muted">{fallback}</span>
  ) : (
    <Money value={value} unit={unit} className={`font-semibold ${tone}`} />
  )
}

function LoanCard({
  loan,
  index,
  result,
  unit,
  onChange,
  onDelete,
}: {
  loan: LoanEntry
  index: number
  result: LoanResult
  unit: DisplayUnit
  onChange: (patch: Partial<LoanEntry>) => void
  onDelete: () => void
}) {
  const label = loanLabel(loan, index)
  const repayError = result.issues.includes('repayExceedsBalance')
  const otherIssues = result.issues.filter((i) => i !== 'repayExceedsBalance')
  const fallback = (v: MoneyInput) => (v === 'unknown' ? '미확정' : '미입력')

  return (
    <section aria-label={`${label} 정보`} className="space-y-4 rounded-2xl border border-line bg-card p-4">
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={loan.name}
          maxLength={LOAN_NAME_MAX_LENGTH}
          placeholder={`대출 ${index + 1} · 대출명 또는 금융기관 (선택)`}
          aria-label={`대출 ${index + 1} 이름`}
          onChange={(e) => onChange({ name: e.target.value })}
          className="h-10 min-w-0 flex-1 rounded-xl border border-line bg-card px-3.5 text-sm font-medium text-ink outline-none placeholder:text-[13px] placeholder:font-normal placeholder:text-ink-muted focus:border-brand-500"
        />
        <button
          type="button"
          onClick={onDelete}
          aria-label={`${label} 삭제`}
          title="대출 삭제"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-loss-50 hover:text-loss-600"
        >
          <Trash2 size={16} />
        </button>
      </div>

      <div>
        <p className="mb-1.5 text-[13px] font-medium text-ink-soft">대출 종류</p>
        <SegmentedControl size="sm" ariaLabel={`${label} 대출 종류`} value={loan.kind} options={LOAN_KINDS} onChange={(kind) => onChange({ kind })} />
      </div>

      <MoneyInputField label="현재 대출 원금 잔액" value={loan.principalBalance} onChange={(v) => onChange({ principalBalance: v })} />
      <div>
        <MoneyInputField
          label="폐업 시 상환 예정 원금"
          hint="폐업 시점에 갚을 원금만 입력하세요. 상환하지 않으면 0을 입력합니다."
          tone="loss"
          value={loan.repayPrincipal}
          onChange={(v) => onChange({ repayPrincipal: v })}
        />
        {repayError && (
          <p role="alert" className="mt-1.5 text-xs text-loss-600">
            {LOAN_ISSUE_MESSAGES.repayExceedsBalance}
          </p>
        )}
      </div>
      <MoneyInputField label="정산일까지 예상 이자" tone="loss" value={loan.interest} onChange={(v) => onChange({ interest: v })} />
      <MoneyInputField label="중도상환수수료 및 기타 정산 비용" tone="loss" value={loan.fees} onChange={(v) => onChange({ fees: v })} />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-medium text-ink-soft">원금 상환 예정일 (선택)</span>
          <input
            type="date"
            value={loan.repayDate ?? ''}
            min="2000-01-01"
            max="2100-12-31"
            onChange={(e) => onChange({ repayDate: e.target.value || null })}
            className="h-11 w-full rounded-xl border border-line bg-card px-3.5 text-[15px] text-ink outline-none focus:border-brand-500"
          />
        </label>
        <div>
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium text-ink-soft">이자·수수료 지급 예정일 (선택)</span>
            <input
              type="date"
              value={loan.costDate ?? ''}
              min="2000-01-01"
              max="2100-12-31"
              onChange={(e) => onChange({ costDate: e.target.value || null })}
              className="h-11 w-full rounded-xl border border-line bg-card px-3.5 text-[15px] text-ink outline-none focus:border-brand-500"
            />
          </label>
          {loan.repayDate && loan.costDate !== loan.repayDate && (
            <button type="button" onClick={() => onChange({ costDate: loan.repayDate })} className="mt-1 text-xs font-medium text-brand-600 hover:underline">
              원금 상환일과 같게
            </button>
          )}
        </div>
      </div>
      <div>
        <p className="mb-1.5 text-[13px] font-medium text-ink-soft">상환 조건</p>
        <SegmentedControl
          size="sm"
          ariaLabel={`${label} 상환 조건`}
          value={loan.condition}
          options={LOAN_CONDITIONS}
          onChange={(condition) => onChange({ condition })}
        />
      </div>
      <p className="text-[11px] text-ink-muted">날짜를 비워 두면 현금흐름에서 &lsquo;날짜 미확정&rsquo;으로 남습니다.</p>

      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-xl bg-surface p-3 text-xs">
        <div>
          <dt className="text-ink-muted">원금 잔액</dt>
          <dd className="mt-0.5">
            <SummaryValue value={result.principalBalance} unit={unit} fallback={fallback(loan.principalBalance)} />
          </dd>
        </div>
        <div>
          <dt className="text-ink-muted">상환 예정 원금</dt>
          <dd className="mt-0.5">
            <SummaryValue value={result.repayPrincipal} unit={unit} fallback={repayError ? '오류 · 제외' : fallback(loan.repayPrincipal)} tone="text-loss-600" />
          </dd>
        </div>
        <div>
          <dt className="text-ink-muted">이자·수수료</dt>
          <dd className="mt-0.5">
            <Money value={result.interestAndFees} unit={unit} className="font-semibold text-loss-600" />
          </dd>
        </div>
        <div>
          <dt className="text-ink-muted">폐업 후 잔여 원금</dt>
          <dd className="mt-0.5">
            <SummaryValue value={result.remainingPrincipal} unit={unit} fallback="계산 불가" />
          </dd>
        </div>
      </dl>

      {otherIssues.length > 0 && (
        <ul className="space-y-1 text-[11px] leading-relaxed text-caution-700">
          {otherIssues.map((i) => (
            <li key={i} className="flex gap-1.5">
              <Badge tone="caution">확인</Badge>
              {LOAN_ISSUE_MESSAGES[i]}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
