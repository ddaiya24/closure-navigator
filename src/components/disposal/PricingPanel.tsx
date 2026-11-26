'use client'

import { useEffect, useState } from 'react'
import { estimatePrice, findReferencePrice, type DetectedItem, type PriceEstimate } from '@/lib/disposal'
import type { SampleState } from './hooks/usePricing'

interface PricingPanelProps {
  items: DetectedItem[]
  stateOf: (query: string) => SampleState | undefined
  onSearch: (query: string, force?: boolean) => void
  onSearchAll: (queries: string[]) => void
  confirmedPrices: Record<string, number> | null
  onConfirm: (prices: Record<string, number>) => void
  onUnlock: () => void
}

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`

const SOURCE_LABEL: Record<PriceEstimate['source'], string> = {
  web: '웹 검색',
  reference: '기준가',
  manual: '직접 입력',
}

function estimateFor(item: DetectedItem, state: SampleState | undefined): PriceEstimate | null {
  if (state?.status !== 'done') return null
  return estimatePrice({
    samples: state.samples,
    searchQuery: item.searchQuery,
    conditionScore: item.conditionScore,
    referencePrice: findReferencePrice(item.name, item.category),
  })
}

// 품목별 중고 추천가와 근거, 출처를 보여 주고 사용자가 가격을 확정한다. 가격은 1개 기준.
export function PricingPanel({
  items,
  stateOf,
  onSearch,
  onSearchAll,
  confirmedPrices,
  onConfirm,
  onUnlock,
}: PricingPanelProps) {
  // 사용자가 직접 고친 가격(1개 기준). 없으면 추천가를 쓴다.
  // 확정했던 가격이 있으면(새로고침 후 등) 그 값으로 시작해, '가격 수정하기'를 눌러도 고친 가격이 유지되게 한다
  const [overrides, setOverrides] = useState<Record<string, string>>(() =>
    confirmedPrices ? Object.fromEntries(Object.entries(confirmedPrices).map(([id, p]) => [id, String(p)])) : {},
  )
  const [problem, setProblem] = useState<string | null>(null)
  const locked = confirmedPrices !== null

  // 이 단계에 들어오면 아직 결과가 없는 검색어를 찾는다(저장된 결과가 있으면 다시 검색하지 않는다)
  const queries = items.map((item) => item.searchQuery)
  const queryKey = queries.join('\n')
  useEffect(() => {
    onSearchAll(queryKey.split('\n'))
  }, [queryKey, onSearchAll])

  const rows = items.map((item) => {
    const state = stateOf(item.searchQuery)
    const estimate = estimateFor(item, state)
    const raw = overrides[item.id]
    const typed = raw !== undefined && raw !== '' ? Number(raw.replace(/[^\d]/g, '')) : null
    const unitPrice = confirmedPrices?.[item.id] ?? typed ?? estimate?.recommendedPrice ?? null
    return { item, state, estimate, raw, unitPrice }
  })
  const total = rows.reduce((sum, r) => sum + (r.unitPrice ?? 0) * r.item.quantity, 0)

  function confirm() {
    const missing = rows.filter((r) => !r.unitPrice || r.unitPrice <= 0)
    if (missing.length > 0) {
      setProblem(`가격이 없는 품목이 ${missing.length}개 있어요: ${missing.map((r) => r.item.name).join(', ')}. 판매가를 직접 입력해 주세요.`)
      return
    }
    setProblem(null)
    onConfirm(Object.fromEntries(rows.map((r) => [r.item.id, r.unitPrice as number])))
  }

  return (
    <section className="rounded-[var(--radius-card)] border border-line bg-card p-5 sm:p-6">
      <h2 className="text-base font-semibold">중고 가격 정하기</h2>
      <p className="mt-1 text-sm text-ink-soft">
        같은 종류 새 제품 가격을 찾아 상태 점수로 추천가를 계산했어요. 추천가는 참고용이니 판매가는 직접 정해 주세요.
      </p>

      <ul className="mt-4 space-y-3">
        {rows.map(({ item, state, estimate, raw, unitPrice }) => (
          <li key={item.id} className="rounded-xl border border-line p-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-semibold">{item.name}</p>
              <p className="text-xs text-ink-muted">
                수량 {item.quantity} · 상태 {item.conditionScore}점
              </p>
            </div>
            <p className="mt-0.5 text-xs text-ink-muted">검색어: {item.searchQuery}</p>

            {state?.status === 'loading' && <p className="mt-2 text-sm text-ink-muted">새 제품 가격을 찾는 중… (최대 1분)</p>}
            {state?.status === 'error' && (
              <div role="alert" className="mt-2 rounded-lg bg-loss-50 px-3 py-2 text-sm text-loss-700">
                <p>{state.error}</p>
                {!locked && (
                  <button type="button" onClick={() => onSearch(item.searchQuery, true)} className="mt-1 font-semibold underline">
                    다시 검색
                  </button>
                )}
              </div>
            )}

            {estimate && (
              <div className="mt-2 rounded-lg bg-surface px-3 py-2 text-sm">
                <p>
                  <span className="mr-1 rounded bg-card px-1.5 py-0.5 text-xs font-semibold text-ink-soft">
                    {SOURCE_LABEL[estimate.source]}
                  </span>
                  {estimate.recommendedPrice !== null ? (
                    <span className="font-semibold tabular">추천가 {won(estimate.recommendedPrice)}</span>
                  ) : (
                    <span className="font-semibold text-caution-700">추천가 없음</span>
                  )}
                  <span className="text-ink-muted"> (1개)</span>
                </p>
                <p className="mt-1 text-xs text-ink-soft">{estimate.basis}</p>
              </div>
            )}

            {state?.status === 'done' && state.samples.length > 0 && (
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer text-ink-soft">
                  출처 {state.samples.length}개 보기
                  {estimate?.source === 'web' && ` (평균에 ${estimate.samples.length}개 사용)`}
                  {estimate?.source === 'reference' && ' (기준가를 써서 참고용)'}
                  {state.fromCache && ' · 저장된 검색 결과'}
                </summary>
                <ul className="mt-2 space-y-1.5">
                  {state.samples.map((s) => {
                    const used = estimate?.source === 'web' && estimate.samples.some((u) => u.url === s.url)
                    return (
                      <li key={s.url} className="text-xs">
                        <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-brand-600 underline">
                          {s.title}
                        </a>
                        <span className="ml-1 tabular">{won(s.price)}</span>
                        <span className="ml-1 text-ink-muted">
                          · {s.popularity !== null ? `리뷰·구매 ${s.popularity.toLocaleString('ko-KR')}` : '리뷰·구매 수 없음'}
                        </span>
                        {used && <span className="ml-1 font-semibold text-gain-700">· 평균에 사용</span>}
                      </li>
                    )
                  })}
                </ul>
              </details>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-sm">
                <span className="text-ink-soft">판매가(1개)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  disabled={locked}
                  value={raw ?? (unitPrice !== null ? String(unitPrice) : '')}
                  placeholder="직접 입력"
                  onChange={(e) => setOverrides((prev) => ({ ...prev, [item.id]: e.target.value.replace(/[^\d]/g, '') }))}
                  className="w-32 rounded-lg border border-line bg-card px-2 py-2 text-right tabular disabled:opacity-70"
                />
                <span>원</span>
              </label>
              {!locked && raw !== undefined && estimate?.recommendedPrice != null && (
                <button
                  type="button"
                  onClick={() =>
                    setOverrides((prev) => {
                      const next = { ...prev }
                      delete next[item.id]
                      return next
                    })
                  }
                  className="text-xs text-ink-muted underline"
                >
                  추천가로 되돌리기
                </button>
              )}
              {!locked && state?.status === 'done' && (
                <button type="button" onClick={() => onSearch(item.searchQuery, true)} className="ml-auto text-xs text-ink-muted underline">
                  다시 검색
                </button>
              )}
            </div>
            {item.quantity > 1 && unitPrice !== null && unitPrice > 0 && (
              <p className="mt-1 text-right text-xs text-ink-soft tabular">
                {item.quantity}개 합계 {won(unitPrice * item.quantity)}
              </p>
            )}
          </li>
        ))}
      </ul>

      <div className="mt-4 flex items-baseline justify-between border-t border-line pt-3">
        <span className="text-sm text-ink-soft">예상 판매 합계</span>
        <span className="text-lg font-semibold tabular">{won(total)}</span>
      </div>

      {problem && !locked && (
        <p role="alert" className="mt-2 rounded-lg bg-loss-50 px-3 py-2 text-sm text-loss-700">
          {problem}
        </p>
      )}

      {!locked && (
        <p className="mt-3 rounded-lg bg-caution-50 px-3 py-2 text-sm text-caution-700">
          가격은 출처 링크에서 한 번 확인해 주세요. 검색 결과의 가격은 할인·품절 등으로 실제와 다를 수 있어요.
        </p>
      )}

      <div className="mt-3">
        {locked ? (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-gain-50 px-3 py-3 text-sm">
            <span className="font-semibold text-gain-700">가격을 확정했어요.</span>
            <button type="button" onClick={onUnlock} className="rounded-lg border border-line bg-card px-3 py-1.5 font-semibold">
              가격 수정하기
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={confirm}
            className="flex min-h-14 w-full items-center justify-center rounded-full bg-brand-600 px-6 hover:bg-brand-700 font-semibold text-white"
          >
            가격 확정
          </button>
        )}
      </div>
    </section>
  )
}
