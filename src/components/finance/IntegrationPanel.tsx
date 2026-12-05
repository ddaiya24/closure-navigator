import { Camera, HandCoins, Link2 } from 'lucide-react'
import { SAMPLE_DISPOSAL_ITEMS, SAMPLE_SUBSIDIES } from '@/lib/finance/data/demoData'
import type { FinanceController } from './hooks/useFinance'
import type { DisposalStatus, SubsidyStatus } from '@/lib/finance/types/integrations'
import { formatMoney } from '@/lib/finance/utils/format'
import { summarizeDisposal, summarizeSubsidies } from '@/lib/finance/utils/integrationCalculator'
import { Badge } from './ui/Badge'
import { Card } from './ui/Card'

const DISPOSAL_STATUS: Record<DisposalStatus, string> = {
  pending: '처분 대기',
  listed: '판매 등록',
  reserved: '예약됨',
  sold: '판매 완료',
  discarded: '폐기',
}

const SUBSIDY_STATUS: Record<SubsidyStatus, { label: string; tone: 'gain' | 'brand' | 'neutral' | 'loss' }> = {
  eligible: { label: '신청 가능', tone: 'neutral' },
  applied: { label: '심사 중', tone: 'neutral' },
  approved: { label: '지급 확정', tone: 'brand' },
  received: { label: '수령 완료', tone: 'gain' },
  rejected: { label: '미선정', tone: 'loss' },
}

/** 팀원 모듈(사진 인식·지원제도) 연동 데이터 확인 패널 */
export function IntegrationPanel({ finance }: { finance: FinanceController }) {
  const { integrations, externalIntegrations, state, actions } = finance
  const unit = state.displayUnit
  const disposal = summarizeDisposal(integrations.disposalItems)
  const subsidy = summarizeSubsidies(integrations.subsidies)

  return (
    <Card
      icon={<Link2 size={18} />}
      title="팀 모듈 연동 데이터"
      subtitle="사진 인식(집기 처분)과 지원제도 매칭 결과를 재무 계산에 반영해요. 단독 테스트용 샘플을 불러올 수 있어요."
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-line p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-card-title flex items-center gap-1.5 text-ink">
              <Camera size={15} className="text-brand-600" /> 사진 인식 물품
            </h3>
            {externalIntegrations.disposal ? (
              <Badge tone="brand">모듈 연결됨</Badge>
            ) : (
              <button
                type="button"
                onClick={() =>
                  actions.setIntegrations({ disposalItems: integrations.disposalItems.length ? [] : SAMPLE_DISPOSAL_ITEMS })
                }
                className="text-xs font-medium text-brand-600 hover:underline"
              >
                {integrations.disposalItems.length ? '샘플 비우기' : '샘플 불러오기'}
              </button>
            )}
          </div>
          {integrations.disposalItems.length === 0 ? (
            <p className="text-xs text-ink-muted">연동된 물품이 없어요.</p>
          ) : (
            <>
              <ul className="divide-y divide-line text-[13px]">
                {integrations.disposalItems.map((item) => (
                  <li key={item.itemId} className="flex items-center justify-between gap-2 py-2">
                    <span className="min-w-0 truncate text-ink-soft">{item.itemName}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      <Badge tone={item.status === 'sold' ? 'gain' : 'neutral'}>{DISPOSAL_STATUS[item.status]}</Badge>
                      <span className="tabular w-24 text-right text-ink">
                        {item.status === 'discarded'
                          ? '—'
                          : formatMoney(item.status === 'sold' ? (item.actualSalePrice ?? item.estimatedPrice) : item.estimatedPrice, unit)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 rounded-xl bg-surface p-3 text-xs leading-relaxed text-ink-soft">
                판매 완료 {disposal.soldCount}건 실제 {formatMoney(disposal.soldActual, unit)} + 미판매 {disposal.pendingCount}건 예상{' '}
                {formatMoney(disposal.pendingEstimated, unit)} ={' '}
                <strong className="text-ink">{formatMoney(disposal.total, unit)}</strong>
                <br />
                판매 완료 물품은 실제 판매액만 반영하여 예상액과 중복 합산하지 않아요.
              </p>
            </>
          )}
        </div>

        <div className="rounded-2xl border border-line p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-card-title flex items-center gap-1.5 text-ink">
              <HandCoins size={15} className="text-brand-600" /> 지원제도
            </h3>
            {externalIntegrations.subsidies ? (
              <Badge tone="brand">모듈 연결됨</Badge>
            ) : (
              <button
                type="button"
                onClick={() => actions.setIntegrations({ subsidies: integrations.subsidies.length ? [] : SAMPLE_SUBSIDIES })}
                className="text-xs font-medium text-brand-600 hover:underline"
              >
                {integrations.subsidies.length ? '샘플 비우기' : '샘플 불러오기'}
              </button>
            )}
          </div>
          {integrations.subsidies.length === 0 ? (
            <p className="text-xs text-ink-muted">
              {externalIntegrations.subsidies
                ? '지원제도 화면에서 확정한 지원제도가 없어요. 확정하면 여기에 지급 확정 금액으로 들어와요.'
                : '연동된 지원제도가 없어요.'}
            </p>
          ) : (
            <>
              <ul className="divide-y divide-line text-[13px]">
                {integrations.subsidies.map((s) => (
                  <li key={s.programId} className="flex items-center justify-between gap-2 py-2">
                    <span className="min-w-0 truncate text-ink-soft">{s.programName}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      <Badge tone={SUBSIDY_STATUS[s.status].tone}>{SUBSIDY_STATUS[s.status].label}</Badge>
                      <span className="tabular w-24 text-right text-ink">
                        {formatMoney(s.status === 'received' ? (s.receivedAmount ?? s.expectedAmount) : s.expectedAmount, unit)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 rounded-xl bg-surface p-3 text-xs leading-relaxed text-ink-soft">
                반영: 지급 확정 {formatMoney(subsidy.approved, unit)} · 수령 완료 {formatMoney(subsidy.received, unit)}
                <br />
                신청 가능·심사 중 {formatMoney(subsidy.potential, unit)}은 현금으로 합산하지 않아요. 수령액이 이미 보유 현금에
                포함되어 있다면 중복되지 않도록 주의해 주세요.
                {/* 지원제도 화면에서 넘어온 금액 안내 (2026-12-05) */}
                {externalIntegrations.subsidies && (
                  <>
                    <br />
                    지원제도 화면에서 확정한 지원제도예요. 공고의 최대 금액 기준이라 실제 받는 금액은 더 적을 수 있어요.
                  </>
                )}
              </p>
            </>
          )}
        </div>
      </div>
    </Card>
  )
}
