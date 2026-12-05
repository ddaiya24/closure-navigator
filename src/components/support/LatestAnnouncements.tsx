'use client'

import { useEffect, useMemo, useState } from 'react'
import type { ProgramMatch, SupportProgram } from '@/lib/support/data/types'
import {
  isClosingSoon,
  openAnnouncements,
  type Announcement,
  type AnnouncementsResult,
} from '@/lib/support/logic/announcements'
import { explainVerdict } from '@/lib/support/logic/explainTemplate'
import { formatKoreanDate } from '@/lib/support/logic/format'
import type { MatchGroups } from '@/lib/support/logic/match'
import { supportDetailUrl } from '@/lib/support/logic/toRoadmapItems'

type LoadState = { status: 'loading' } | { status: 'failed' } | { status: 'loaded'; items: Announcement[] }

/** 화면에 보여 줄 최대 공고 수 */
const MAX_ITEMS = 10

function period(a: Announcement): string {
  if (!a.recruitStart && !a.recruitEnd) return '공고에서 확인'
  return `${a.recruitStart ? formatKoreanDate(a.recruitStart) : ''} ~ ${a.recruitEnd ? formatKoreanDate(a.recruitEnd) : ''}`
}

const VERDICT_TEXT = { eligible: '받을 수 있음', check: '확인 필요', ineligible: '해당 없음' } as const
const CONFIRMED_TEXT = '확정됨'

interface LatestAnnouncementsProps {
  today: string
  /** 위 판정 결과 (직접 입력 + 구조화 공고) */
  groups: MatchGroups
  programsById: ReadonlyMap<string, SupportProgram>
  /** 기업마당 공고 ID → 판정을 보여 줄 제도 ID (mergePrograms 결과) */
  announcementPrograms: Readonly<Record<string, string[]>>
}

/**
 * 기업마당 최신 공고 (서버 라우트 /api/support/announcements).
 * - 조건을 정리한(AI 구조화) 공고: 위 판정 결과를 함께 보여 준다
 *   (직접 입력한 제도와 같은 사업이면 그 제도의 판정)
 * - 아직 정리하지 않은 공고: '새 공고(조건 정리 전)' 표시와 제목·기관·접수 기간·원문 링크만
 * 실패하면 오류 없이 안내 한 줄만 보여 준다.
 */
export function LatestAnnouncements({ today, groups, programsById, announcementPrograms }: LatestAnnouncementsProps) {
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const matchesById = useMemo(
    () => new Map<string, ProgramMatch>([...groups.eligible, ...groups.check, ...groups.ineligible].map((m) => [m.programId, m])),
    [groups],
  )

  useEffect(() => {
    let cancelled = false
    fetch('/api/support/announcements')
      .then((res) => (res.ok ? (res.json() as Promise<AnnouncementsResult>) : null))
      .then((result) => {
        if (cancelled) return
        setState(result?.ok ? { status: 'loaded', items: result.items } : { status: 'failed' })
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'failed' })
      })
    return () => {
      cancelled = true
    }
  }, [])

  const items = state.status === 'loaded' ? openAnnouncements(state.items, today).slice(0, MAX_ITEMS) : []

  return (
    <section className="sp-group" aria-labelledby="sp-group-announcements">
      <h2 id="sp-group-announcements" className="sp-group__title">
        최신 공고
      </h2>
      <p className="sp-muted sp-small">
        기업마당에 새로 올라온 폐업·재기 관련 공고예요. 조건을 정리한 공고는 판정 결과를 함께 보여 드려요.
        ‘새 공고(조건 정리 전)’ 표시가 있는 공고는 아직 위 판정에 넣지 않았어요.
      </p>

      {state.status === 'loading' && (
        <p className="sp-muted" role="status">
          최신 공고를 불러오는 중이에요…
        </p>
      )}
      {state.status === 'failed' && <p className="sp-muted">최신 공고를 불러오지 못했어요.</p>}
      {state.status === 'loaded' && items.length === 0 && <p className="sp-muted">지금 접수 중인 관련 공고가 없어요.</p>}

      {items.length > 0 && (
        <ul className="sp-announcements">
          {items.map((a) => {
            const soon = isClosingSoon(a, today)
            const programIds = announcementPrograms[a.id] ?? []
            const structured = programIds.length > 0
            return (
              <li key={a.id} className={`sp-announcement ${soon ? 'sp-announcement--soon' : ''}`}>
                <p className="sp-program__meta">
                  {!structured && <span className="sp-tag">새 공고(조건 정리 전)</span>}
                  {soon && <span className="sp-tag sp-tag--soon">마감 임박</span>}
                </p>
                <p className="sp-announcement__title">{a.title}</p>
                <p className="sp-muted sp-small">
                  {a.agency || '기관 미표시'} · 접수 {period(a)}
                </p>
                {programIds.map((id) => (
                  <AnnouncementVerdict key={id} program={programsById.get(id)} match={matchesById.get(id)} />
                ))}
                {a.url && (
                  <a className="sp-link" href={a.url} target="_blank" rel="noopener noreferrer">
                    공고 원문 보기 ↗
                  </a>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

/** 조건을 정리한 공고의 판정 (판정 카드로 가는 링크 포함) */
function AnnouncementVerdict({ program, match }: { program?: SupportProgram; match?: ProgramMatch }) {
  if (!program) return null
  const anchor = `#${supportDetailUrl(program.id).split('#')[1]}`
  if (!match) return <p className="sp-muted sp-small">{program.name}: 모집이 끝나 판정에서 뺐어요.</p>
  return (
    <div className="sp-announcement__verdict">
      <p className="sp-program__meta">
        <span className={`sp-tag sp-tag--${match.verdict}`}>{match.confirmedByUser ? CONFIRMED_TEXT : VERDICT_TEXT[match.verdict]}</span>
        {program.origin === 'ai-structured' && <span className="sp-tag sp-tag--review">자동 정리</span>}
        {program.origin === 'manual' && <span className="sp-muted sp-small">{program.name}</span>}
      </p>
      <p className="sp-small">{explainVerdict(match, program)}</p>
      <a className="sp-link sp-small" href={anchor}>
        판정 자세히 보기
      </a>
    </div>
  )
}
