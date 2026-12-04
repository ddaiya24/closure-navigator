'use client'

import { ChevronDown } from 'lucide-react'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import type { ProgramMatch, SupportProgram } from '@/lib/support/data/types'
import { originalMatch } from '@/lib/support/logic/confirmed'
import { explainRuleResult } from '@/lib/support/logic/explainTemplate'
import { formatKoreanDate, formatWon } from '@/lib/support/logic/format'
import { getRecruitStatus } from '@/lib/support/logic/match'
import type { AnnouncementLink } from '@/lib/support/logic/structuredPrograms'
import { supportDetailUrl } from '@/lib/support/logic/toRoadmapItems'
import { useExplanation } from './hooks/useExplanation'

interface ProgramCardProps {
  program: SupportProgram
  match: ProgramMatch
  /** 오늘 (YYYY-MM-DD) */
  today: string
  /** 같은 사업의 최신 공고 (직접 입력한 제도에만, 없으면 빈 배열) */
  latestLinks: readonly AnnouncementLink[]
  /** 체크한 준비 서류 문구 */
  checked: readonly string[]
  onToggleDocument: (item: string) => void
  /** 확정하거나(true) 확정을 취소한다(false) */
  onConfirmChange: (value: boolean) => void
}

const VERDICT_TEXT = { eligible: '받을 수 있음', check: '확인 필요', ineligible: '해당 없음' } as const

/** 지원제도 카드. 제목을 누르면 상세(신청처·순서·서류·출처)가 펼쳐진다 */
export function ProgramCard({
  program,
  match,
  today,
  latestLinks,
  checked,
  onToggleDocument,
  onConfirmChange,
}: ProgramCardProps) {
  // 로드맵에서 '/support#sp-제도id'로 들어오면 이 카드를 펼친다 (브라우저에서만 그려지는 컴포넌트라 location을 바로 읽어도 된다)
  const anchor = supportDetailUrl(program.id).split('#')[1]
  const [open, setOpen] = useState(() => window.location.hash === `#${anchor}`)
  const cardRef = useRef<HTMLElement | null>(null)
  const detailId = useId()
  const reasonsId = useId()
  const [showReasons, setShowReasons] = useState(false)
  // 판정 이유 문장: 처음엔 템플릿, 카드가 화면에 보이면 차례대로 AI 문장으로 바꾼다
  // 사용자가 확정한 제도도 이유 문장은 원래 판정('확인 필요')으로 쓴다 (확인할 조건이 남아 있으므로)
  const judged = useMemo(() => originalMatch(match), [match])
  const { explanation, ref: explanationRef } = useExplanation(judged, program)
  const setCardRef = useCallback(
    (node: HTMLElement | null) => {
      cardRef.current = node
      explanationRef(node)
    },
    [explanationRef],
  )

  useEffect(() => {
    // '해당 없음' 카드는 접힌 목록(<details>) 안에 있으므로 그 목록도 펼친다
    const reveal = () => {
      const details = cardRef.current?.closest('details')
      if (details) details.open = true
      cardRef.current?.scrollIntoView({ block: 'start' })
    }
    if (window.location.hash === `#${anchor}`) reveal()
    // 같은 화면의 링크(최신 공고의 '판정 자세히 보기')로 주소의 #이 바뀌어도 펼친다
    const onHashChange = () => {
      if (window.location.hash !== `#${anchor}`) return
      setOpen(true)
      reveal()
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [anchor])
  const aiStructured = program.origin === 'ai-structured'
  const rules = new Map(program.rules.map((rule) => [rule.id, rule]))
  const upcoming = getRecruitStatus(program, today) === 'upcoming'
  const { documents } = program.apply
  const checkedCount = documents.filter((d) => checked.includes(d)).length
  // '확인 필요' 제도만 사용자가 확정할 수 있다 ('받을 수 있음'은 처음부터 확정된 지원제도에 들어간다)
  const canConfirm = match.verdict === 'check'
  const confirmed = match.confirmedByUser === true

  return (
    <article id={anchor} ref={setCardRef} className={`sp-program sp-program--${match.verdict}`}>
      <header className="sp-program__head">
        <div className="sp-program__title-row">
          <h3 className="sp-program__title">
            <button
              type="button"
              className={`sp-program__toggle${canConfirm ? ' sp-program__toggle--compact' : ''}`}
              aria-expanded={open}
              aria-controls={detailId}
              onClick={() => setOpen((v) => !v)}
            >
              <span>{program.name}</span>
              <ChevronDown
                className="sp-program__chevron"
                data-open={open ? 'true' : 'false'}
                size={18}
                strokeWidth={1.5}
                aria-hidden="true"
              />
            </button>
          </h3>
          {canConfirm && (
            <button type="button" className="sp-confirm-button" onClick={() => onConfirmChange(true)}>
              지원제도 확정
            </button>
          )}
        </div>
        <p className="sp-program__meta">
          <span className={`sp-tag sp-tag--${judged.verdict}`}>{VERDICT_TEXT[judged.verdict]}</span>
          {confirmed && (
            <>
              <span className="sp-tag sp-tag--eligible">직접 확정함</span>
              <button type="button" className="sp-text-button sp-small" onClick={() => onConfirmChange(false)}>
                확정 취소
              </button>
            </>
          )}
          {upcoming && <span className="sp-tag">모집 전</span>}
          {aiStructured ? (
            <span className="sp-tag sp-tag--review">자동 정리</span>
          ) : (
            program.needsReview && <span className="sp-tag sp-tag--review">원문 확인 필요</span>
          )}
          <span className="sp-muted">{program.provider}</span>
        </p>
      </header>

      <p className="sp-program__benefit">{program.benefit.summary}</p>
      {program.benefit.maxAmount !== null && (
        <p className="sp-program__amount">최대 {formatWon(program.benefit.maxAmount)}</p>
      )}
      <p className="sp-muted sp-small">
        {formatKoreanDate(program.basis.asOf)} 기준 정보{aiStructured && ' · 기업마당 공고를 자동 정리'}
      </p>

      {aiStructured && (
        <div className="sp-ai">
          <p className="sp-notice" role="note">
            자동 정리된 정보예요. 공고 원문을 꼭 확인하세요.
          </p>
          {program.unmappedConditions.length > 0 && (
            <div>
              <p className="sp-detail__title">이 조건은 직접 확인하세요</p>
              <ul className="sp-detail__list">
                {program.unmappedConditions.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            </div>
          )}
          <a className="sp-link" href={program.basis.sourceUrl} target="_blank" rel="noopener noreferrer">
            공고 원문 보기 ↗
          </a>
        </div>
      )}

      {latestLinks.length > 0 && (
        <ul className="sp-latest">
          {latestLinks.map((link) => (
            <li key={link.announcementId}>
              <span className="sp-tag">최신 공고</span>{' '}
              <a className="sp-link" href={link.url} target="_blank" rel="noopener noreferrer">
                {link.title} ↗
              </a>
            </li>
          ))}
        </ul>
      )}

      <div className="sp-reasons">
        <p className="sp-reasons__summary" aria-live="polite">
          {/* AI 문장이 도착하면 템플릿 문장과 부드럽게 바뀐다 (2026-12-03) */}
          <span key={explanation.source} className="motion-fade-in">
            {explanation.text}
            {explanation.source === 'ai' && <span className="sp-reasons__badge">AI가 쓴 설명</span>}
          </span>
        </p>
        {match.ruleResults.length > 0 && (
          <>
            <button
              type="button"
              className="sp-reasons__toggle"
              aria-expanded={showReasons}
              aria-controls={reasonsId}
              onClick={() => setShowReasons((v) => !v)}
            >
              {showReasons ? '조건별 판정 접기' : '자세히'}
            </button>
            <ul id={reasonsId} className="sp-reasons__list" hidden={!showReasons}>
              {match.ruleResults.map((result) => (
                <li key={result.ruleId} className={`sp-reason sp-reason--${result.status}`}>
                  {explainRuleResult(result, rules.get(result.ruleId))}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div id={detailId} className="sp-detail" hidden={!open}>
        {/* AI 구조화 공고는 안내와 직접 확인할 조건을 카드에 바로 보여 준다 (위) */}
        {!aiStructured && program.unmappedConditions.length > 0 && (
          <section className="sp-detail__section">
            <h4 className="sp-detail__title">이 조건은 직접 확인하세요</h4>
            <ul className="sp-detail__list">
              {program.unmappedConditions.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          </section>
        )}

        <section className="sp-detail__section">
          <h4 className="sp-detail__title">모집 기간</h4>
          <p>
            {program.recruitNote ??
              (program.recruitPeriod
                ? `${formatKoreanDate(program.recruitPeriod.start)} ~ ${formatKoreanDate(program.recruitPeriod.end)}`
                : '공고에서 확인해 주세요')}
          </p>
        </section>

        <section className="sp-detail__section">
          <h4 className="sp-detail__title">신청처</h4>
          <p>{program.apply.where}</p>
        </section>

        <section className="sp-detail__section">
          <h4 className="sp-detail__title">신청 순서</h4>
          {program.apply.steps.length > 0 ? (
            <ol className="sp-detail__list">
              {program.apply.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          ) : (
            <p className="sp-muted">공고에서 확인 중이에요.</p>
          )}
        </section>

        <section className="sp-detail__section">
          <h4 className="sp-detail__title">
            준비 서류{documents.length > 0 && ` (${checkedCount}/${documents.length})`}
          </h4>
          {documents.length > 0 ? (
            <ul className="sp-checklist">
              {documents.map((doc) => (
                <li key={doc}>
                  <label className="sp-checklist__item">
                    <input type="checkbox" checked={checked.includes(doc)} onChange={() => onToggleDocument(doc)} />
                    <span>{doc}</span>
                  </label>
                </li>
              ))}
            </ul>
          ) : (
            <p className="sp-muted">공고에서 확인 중이에요.</p>
          )}
        </section>

        <section className="sp-detail__section sp-detail__links">
          <a className="sp-link" href={program.apply.url} target="_blank" rel="noopener noreferrer">
            공식 신청 페이지 열기 ↗
          </a>
          <a className="sp-link sp-link--muted" href={program.basis.sourceUrl} target="_blank" rel="noopener noreferrer">
            출처: {program.basis.sourceTitle} ↗
          </a>
        </section>
      </div>
    </article>
  )
}
