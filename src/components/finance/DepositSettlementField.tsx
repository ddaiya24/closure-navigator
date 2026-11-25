'use client'

import { AlertTriangle, ChevronDown, Info, Scale } from 'lucide-react'
import { useId, useState } from 'react'
import type { FinanceController } from './hooks/useFinance'
import { useCashFlowActions } from './hooks/useCashFlow'
import type { DepositOverlap, DepositOverlapDecision } from '@/lib/finance/types/deposit'
import type { DisplayUnit } from '@/lib/finance/types/finance'
import {
  createEmptyDepositSettlement,
  DEPOSIT_DEDUCTION_FIELDS,
  DEPOSIT_NOTE_MAX_LENGTH,
  switchDepositMode,
} from '@/lib/finance/utils/depositSettlement'
import { formatMoney } from '@/lib/finance/utils/format'
import { Badge } from './ui/Badge'
import { Money } from './ui/Money'
import { MoneyInputField } from './ui/MoneyInputField'
import { SegmentedControl } from './ui/SegmentedControl'

interface DepositSettlementFieldProps {
  finance: FinanceController
  label: string
  hint?: string
}

/**
 * '반환받을 임대보증금' 입력 영역.
 * 기존 단일 입력(직접 입력)과 '보증금 정산 상세 계산'(계약상 보증금 − 공제 예정액) 중 선택한다.
 */
export function DepositSettlementField({ finance, label, hint }: DepositSettlementFieldProps) {
  const { state, summary, actions } = finance
  const { inputs, displayUnit: unit } = state
  const deposit = inputs.depositSettlement ?? createEmptyDepositSettlement()
  const settlement = summary.depositSettlement
  const [open, setOpen] = useState(true)
  const panelId = useId()
  const { setDate } = useCashFlowActions(finance)

  const setMode = (mode: 'simple' | 'detailed') => {
    actions.setDepositSettlement((cur) => switchDepositMode(cur, mode, inputs.assets.depositReturn))
    if (mode === 'detailed') setOpen(true)
  }

  return (
    <div className="rounded-2xl border border-dashed border-line p-3 sm:p-4">
      <div className="mb-3">
        <SegmentedControl
          size="sm"
          ariaLabel="임대보증금 입력 방식"
          value={deposit.mode}
          options={[
            { value: 'simple', label: '직접 입력' },
            { value: 'detailed', label: '보증금 정산 상세 계산' },
          ]}
          onChange={setMode}
        />
      </div>

      {deposit.mode === 'simple' || !settlement ? (
        <MoneyInputField
          label={label}
          hint={hint}
          tone="gain"
          value={inputs.assets.depositReturn}
          onChange={(v) => actions.setAsset('depositReturn', v)}
        />
      ) : (
        <div className="space-y-3">
          <SettlementResult finance={finance} />

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls={panelId}
            className="flex w-full items-center justify-between rounded-xl px-1 py-1.5 text-[13px] font-medium text-ink-soft hover:text-ink"
          >
            <span>보증금 정산 상세 입력 {open ? '접기' : '펼치기'}</span>
            <ChevronDown size={16} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>

          {open && (
            <div id={panelId} className="space-y-4">
              <MoneyInputField
                label="계약상 임대보증금"
                hint="임대차계약서에 적힌 보증금 전액"
                tone="gain"
                value={deposit.contractDeposit}
                onChange={(v) => actions.setDepositSettlement((cur) => ({ ...cur, contractDeposit: v }))}
              />
              <p className="flex gap-1.5 text-xs leading-relaxed text-ink-muted">
                <Info size={13} className="mt-0.5 shrink-0" />
                아래 공제 항목은 계약·합의에 따라 달라집니다. 임대인과 보증금에서 빼기로 합의했거나 확인한 금액만 입력하세요.
              </p>
              {DEPOSIT_DEDUCTION_FIELDS.map((f) => (
                <div key={f.key}>
                  <MoneyInputField
                    label={f.label}
                    hint={f.hint}
                    tone="loss"
                    value={deposit.deductions[f.key]}
                    onChange={(v) =>
                      actions.setDepositSettlement((cur) => ({ ...cur, deductions: { ...cur.deductions, [f.key]: v } }))
                    }
                  />
                  {f.key === 'other' && (
                    <input
                      type="text"
                      value={deposit.otherNote}
                      maxLength={DEPOSIT_NOTE_MAX_LENGTH}
                      placeholder="기타 공제 내용 (예: 청소비, 미납 공과금)"
                      aria-label="기타 공제액 설명"
                      onChange={(e) => actions.setDepositSettlement((cur) => ({ ...cur, otherNote: e.target.value }))}
                      className="mt-2 h-10 w-full rounded-xl border border-line bg-card px-3.5 text-sm text-ink outline-none placeholder:text-[13px] placeholder:text-ink-muted focus:border-brand-500"
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          {settlement.overlaps.length > 0 && (
            <div className="space-y-2.5">
              {settlement.overlaps.map((o) => (
                <OverlapCheck
                  key={o.id}
                  overlap={o}
                  unit={unit}
                  onDecide={(decision) =>
                    actions.setDepositSettlement((cur) => ({
                      ...cur,
                      overlapDecisions: { ...cur.overlapDecisions, [o.id]: decision },
                    }))
                  }
                />
              ))}
            </div>
          )}
        </div>
      )}

      <label className="mt-4 block">
        <span className="mb-1.5 block text-[13px] font-medium text-ink-soft">임대보증금 반환 예정일 (선택)</span>
        <input
          type="date"
          value={inputs.cashFlow?.dates.depositReturn ?? ''}
          min="2000-01-01"
          max="2100-12-31"
          onChange={(e) => setDate({ type: 'schedule', key: 'depositReturn' }, e.target.value || null)}
          className="h-11 w-full rounded-xl border border-line bg-card px-3.5 text-[15px] text-ink outline-none focus:border-brand-500"
        />
        <span className="mt-1.5 block text-xs text-ink-muted">날짜별 현금흐름에 반영됩니다. 비워 두면 &lsquo;날짜 미확정&rsquo;입니다.</span>
      </label>
    </div>
  )
}

/** 계약상 보증금 · 공제 합계 · 예상 반환액 요약 (예상 반환액을 가장 크게) */
function SettlementResult({ finance }: { finance: FinanceController }) {
  const { summary, state } = finance
  const unit = state.displayUnit
  const { result } = summary.depositSettlement!
  const note = state.inputs.depositSettlement?.otherNote.trim()

  return (
    <div className="space-y-2.5">
      <div className="rounded-xl bg-gain-50 px-3.5 py-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-gain-700">예상 반환 보증금 (공제 후)</p>
          <Badge tone="caution">예상액</Badge>
        </div>
        <div className="mt-1">
          {result.expectedReturn !== null ? (
            <Money value={result.expectedReturn} unit={unit} className="text-2xl font-semibold text-gain-700" />
          ) : result.contractStatus === 'unknown' ? (
            <p className="text-sm font-medium text-caution-700">계약상 보증금 미확정 — 계산에서 제외</p>
          ) : (
            <p className="text-sm font-medium text-ink-muted">계약상 보증금을 입력하면 계산됩니다</p>
          )}
        </div>
        <dl className="mt-2.5 grid grid-cols-2 gap-2 border-t border-gain-100 pt-2.5 text-xs">
          <div>
            <dt className="text-ink-muted">계약상 보증금</dt>
            <dd className="mt-0.5 font-semibold text-ink">
              {result.contractDeposit !== null ? (
                <Money value={result.contractDeposit} unit={unit} />
              ) : result.contractStatus === 'unknown' ? (
                <Badge tone="caution">미확정</Badge>
              ) : (
                <Badge>미입력</Badge>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">공제 합계</dt>
            <dd className="mt-0.5 font-semibold text-loss-600">
              {result.totalDeduction > 0 ? '−' : ''}
              <Money value={result.totalDeduction} unit={unit} />
            </dd>
          </div>
        </dl>
        <ul className="mt-2 space-y-0.5 text-[11px] text-ink-muted">
          {result.deductions.map((d) => (
            <li key={d.key} className="flex justify-between gap-2">
              <span className="truncate">
                {d.label}
                {d.key === 'other' && note ? ` (${note})` : ''}
              </span>
              <span className="tabular shrink-0">
                {d.status === 'unknown' ? '미확정 · 제외' : d.status === 'empty' ? '미입력 · 0원' : formatMoney(d.amount ?? 0, unit)}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {result.excessDeduction > 0 && (
        <p className="flex gap-2 rounded-xl bg-loss-50 p-3 text-xs leading-relaxed text-loss-700">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          <span>
            공제 예정액이 보증금보다 많아 반환액은 0원으로 계산했습니다.{' '}
            <strong>추가 정산 가능 금액 {formatMoney(result.excessDeduction, unit)}</strong>은 보증금으로 충당되지 않는 금액으로, 잔여 현금
            계산에 자동 반영하지 않았습니다. 현금으로 정산해야 한다면 폐업 지출에 입력하세요.
          </span>
        </p>
      )}
      {result.hasUnknownDeduction && (
        <p className="flex gap-2 rounded-xl bg-caution-50 p-3 text-xs leading-relaxed text-caution-700">
          <Info size={14} className="mt-0.5 shrink-0" />
          <span>미확정 공제 항목은 계산에서 제외했습니다. 실제 반환액은 이보다 적을 수 있습니다.</span>
        </p>
      )}
      <p className="flex gap-1.5 text-[11px] leading-relaxed text-ink-muted">
        <Scale size={12} className="mt-0.5 shrink-0" />
        입력·확인한 공제 예정액을 기준으로 한 예상액이며, 확정된 법적 반환액이 아닙니다. 실제 반환액은 임대차계약과 임대인과의 정산에 따라
        달라질 수 있습니다.
      </p>
    </div>
  )
}

const DECISIONS: { value: DepositOverlapDecision; label: string }[] = [
  { value: 'sameCost', label: '같은 비용 (보증금에서 공제)' },
  { value: 'separateCash', label: '별개 비용 (현금 지급)' },
]

/** 기존 폐업 지출과 보증금 공제가 겹칠 수 있을 때 사용자에게 명시적으로 확인받는다 */
function OverlapCheck({
  overlap: o,
  unit,
  onDecide,
}: {
  overlap: DepositOverlap
  unit: DisplayUnit
  onDecide: (d: DepositOverlapDecision) => void
}) {
  const pending = o.decision === null
  const uncovered = o.deductionAmount - o.coveredAmount

  return (
    <div className={`rounded-xl border p-3 text-xs leading-relaxed ${pending ? 'border-caution-500 bg-caution-50' : 'border-line bg-surface'}`}>
      <p className={`flex items-center gap-1.5 font-semibold ${pending ? 'text-caution-700' : 'text-ink-soft'}`}>
        <AlertTriangle size={14} className="shrink-0" />
        {pending ? '중복 차감 확인 필요' : '중복 확인 완료'} · {o.expenseLabel}
      </p>
      <p className="mt-1 text-ink-soft">
        폐업 지출의 &lsquo;{o.expenseLabel}&rsquo;에 <strong>{formatMoney(o.expenseAmount, unit)}</strong>이 입력되어 있고, 보증금에서{' '}
        {o.deductionLabel} <strong>{formatMoney(o.deductionAmount, unit)}</strong>을 공제할 예정입니다. 같은 비용인가요?
      </p>
      <div className="mt-2">
        <SegmentedControl size="sm" ariaLabel={`${o.expenseLabel} 중복 여부`} value={o.decision} options={DECISIONS} onChange={onDecide} />
      </div>
      <p className="mt-2 text-ink-muted">
        {o.decision === 'separateCash'
          ? '지출 금액을 그대로 계산합니다.'
          : `${pending ? '확인 전까지는 중복 차감을 막기 위해 ' : ''}보증금으로 충당되는 ${formatMoney(o.excludedFromExpense, unit)}을 지출 계산에서 제외합니다.`}{' '}
        입력한 지출 금액은 바뀌지 않습니다.
        {o.decision !== 'separateCash' && uncovered > 0 && ` 보증금을 넘는 공제분 ${formatMoney(uncovered, unit)}은 보증금으로 충당되지 않아 지출에서 빼지 않았습니다.`}
      </p>
    </div>
  )
}
