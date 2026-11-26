import { AlertTriangle, CalendarDays, Check, ExternalLink, FileText, ShieldAlert } from 'lucide-react'
import type { TaxChecklistState, TaxFiling, TaxFilingId } from '@/lib/finance/types/tax'
import { formatDateKo } from '@/lib/finance/utils/format'
import { daysUntil } from '@/lib/finance/utils/taxDeadlineCalculator'
import { Badge } from './ui/Badge'

function DeadlineBlock({ filing }: { filing: TaxFiling }) {
  const { deadline } = filing
  if (deadline.kind === 'undetermined') {
    return (
      <div className="rounded-xl bg-surface p-3.5">
        <p className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-soft">
          <CalendarDays size={14} /> 기한: 공식 자료 확인 필요
        </p>
        <p className="mt-1 text-xs leading-relaxed text-ink-muted">{deadline.note}</p>
      </div>
    )
  }
  const d = daysUntil(deadline.adjustedDate!)
  return (
    <div className="rounded-xl bg-brand-50 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[13px] font-semibold text-brand-900">
          <CalendarDays size={14} />
          {deadline.periodStart && <span className="tabular">{formatDateKo(deadline.periodStart)} ~ </span>}
          <span className="tabular">{formatDateKo(deadline.adjustedDate!)}</span>
        </p>
        <span className={`date-stamp ${d < 0 ? 'date-stamp--late' : d === 0 ? 'date-stamp--today' : ''}`}>{d < 0 ? `${-d}일 지남` : d === 0 ? '오늘' : `D-${d}`}</span>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-brand-700">
        <strong>{deadline.kind === 'adjusted' ? '휴일 보정 예상 기한' : '기본 법정기한'}</strong>
        {deadline.kind === 'adjusted' && deadline.statutoryDate && <> (법정기한 {formatDateKo(deadline.statutoryDate)})</>} — {deadline.note}
      </p>
    </div>
  )
}

export function TaxChecklist({
  filings,
  checklist,
  onToggle,
}: {
  filings: TaxFiling[]
  checklist: TaxChecklistState
  onToggle: (id: TaxFilingId) => void
}) {
  return (
    <ul className="space-y-4">
      {filings.map((f) => {
        const done = !!checklist[f.id]
        return (
          <li
            key={f.id}
            className={`rounded-[var(--radius-card)] border bg-card p-5 transition-colors sm:p-6 ${done ? 'border-gain-100 bg-gain-50/30' : 'border-line'}`}
          >
            <div className="flex items-start gap-3.5">
              <button
                type="button"
                role="checkbox"
                aria-checked={done}
                aria-label={`${f.name} 완료 표시`}
                onClick={() => onToggle(f.id)}
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition-colors ${
                  done ? 'border-gain-500 bg-gain-500 text-white' : 'border-line hover:border-brand-500'
                }`}
              >
                {done && <Check size={14} strokeWidth={3} />}
              </button>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className={`text-card-title ${done ? 'text-ink-muted line-through' : 'text-ink'}`}>{f.name}</h3>
                  {f.needsOfficialCheck && (
                    <Badge tone="caution" icon={<ShieldAlert size={11} />}>
                      공식 자료 확인 필요
                    </Badge>
                  )}
                  {f.reviewRequired && (
                    <Badge tone="loss" icon={<AlertTriangle size={11} />}>
                      별도 검토
                    </Badge>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-ink-muted">적용 대상: {f.target}</p>
                {f.reviewReason && <p className="mt-2 text-xs text-loss-600">{f.reviewReason}</p>}

                <div className="mt-4">
                  <DeadlineBlock filing={f} />
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div>
                    <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-soft">
                      <FileText size={13} /> 준비할 서류
                    </p>
                    <ul className="space-y-1 text-[13px] text-ink-soft">
                      {f.documents.map((d) => (
                        <li key={d} className="flex gap-1.5">
                          <span className="text-ink-muted">·</span>
                          {d}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-soft">
                      <AlertTriangle size={13} /> 주의사항
                    </p>
                    <ul className="space-y-1 text-[13px] leading-relaxed text-ink-soft">
                      {f.cautions.map((c) => (
                        <li key={c} className="flex gap-1.5">
                          <span className="text-ink-muted">·</span>
                          {c}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {f.links.map((l) => (
                    <a
                      key={l.url}
                      href={l.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium text-brand-600 transition-colors hover:border-brand-200 hover:bg-brand-50"
                    >
                      {l.label} <ExternalLink size={11} />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
