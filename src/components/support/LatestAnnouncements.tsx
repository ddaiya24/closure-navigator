'use client'

import { useEffect, useState } from 'react'
import {
  isClosingSoon,
  openAnnouncements,
  type Announcement,
  type AnnouncementsResult,
} from '@/lib/support/logic/announcements'
import { formatKoreanDate } from '@/lib/support/logic/format'

type LoadState = { status: 'loading' } | { status: 'failed' } | { status: 'loaded'; items: Announcement[] }

/** 화면에 보여 줄 최대 공고 수 */
const MAX_ITEMS = 10

function period(a: Announcement): string {
  if (!a.recruitStart && !a.recruitEnd) return '공고에서 확인'
  return `${a.recruitStart ? formatKoreanDate(a.recruitStart) : ''} ~ ${a.recruitEnd ? formatKoreanDate(a.recruitEnd) : ''}`
}

/**
 * 기업마당 최신 공고 (서버 라우트 /api/support/announcements).
 * 아직 조건을 정리하지 않은 공고라 추천 판정에는 넣지 않고, 제목·기관·접수 기간·원문 링크만 보여 준다.
 * 실패하면 오류 없이 안내 한 줄만 보여 준다.
 */
export function LatestAnnouncements({ today }: { today: string }) {
  const [state, setState] = useState<LoadState>({ status: 'loading' })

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
        📰 최신 공고
      </h2>
      <p className="sp-muted sp-small">
        기업마당에 새로 올라온 폐업·재기 관련 공고예요. 조건을 아직 정리하지 않아서 위 판정에는 넣지 않았어요.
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
            return (
              <li key={a.id} className={`sp-announcement ${soon ? 'sp-announcement--soon' : ''}`}>
                <p className="sp-program__meta">
                  <span className="sp-tag">새 공고(조건 정리 전)</span>
                  {soon && <span className="sp-tag sp-tag--soon">마감 임박</span>}
                </p>
                <p className="sp-announcement__title">{a.title}</p>
                <p className="sp-muted sp-small">
                  {a.agency || '기관 미표시'} · 접수 {period(a)}
                </p>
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
