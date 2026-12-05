'use client'

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { schedules, subscribeSchedules, type PersonalSchedule } from '@/lib/calendar'
import { previewCommunity, subscribe as subscribeCommunity } from '@/lib/community/local'
import type { Post } from '@/lib/community/types'
import { loadSession, subscribeDisposal, type DisposalSession } from '@/lib/disposal'
import {
  calculateFinance,
  createLocalStorageRepository,
  type FinanceState,
  type FinanceSummary,
  type IntegrationData,
  type SubsidyRecord,
} from '@/lib/finance'
// 재무 모듈의 공개 API(@/lib/finance)에는 현금 흐름 계산이 아직 없다. 재무 화면(useCashFlow)과 같은 함수를 읽기만 한다.
// 재무 담당이 공개 API에 내보내면 그쪽 import로 바꾼다 (README '재무 현금 흐름' 참고).
import { buildCashFlowEvents, simulateCashFlow, startBalanceOf, todayInSeoul } from '@/lib/finance/utils/cashFlow'

/**
 * 대시보드가 읽는 다른 기능의 저장 데이터 (모두 브라우저 localStorage).
 * 서버 렌더링 중에는 읽지 않고, 화면을 이어받은 뒤(effect) 읽는다. 다른 탭에서 바뀌면 다시 읽는다.
 * 'loading'은 아직 읽기 전이라는 뜻이다 (빈 데이터 null·[]과 구분해 '정보를 입력해주세요'가 깜빡이지 않게).
 * 모두 읽었는지는 isDashboardReady(@/lib/dashboard)로 판단하고, 그 전에는 DashboardSkeleton을 그린다.
 */

export type Loadable<T> = T | 'loading'

/** 화면을 이어받았는지 (서버 HTML 단계에서는 false) */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  )
}

function noopSubscribe() {
  return () => {}
}

export interface FinanceSnapshot {
  summary: FinanceSummary
  /** 재무정보를 하나라도 입력했는지 (빈 저장값이면 false → 입력 안내) */
  entered: boolean
  /** 날짜별 예상 잔액 (기준일 시작 잔액 + 날짜가 정해진 현금 이동). 2개 미만이면 그래프를 그리지 않는다 */
  balances: number[]
}

function toSnapshot(state: FinanceState, subsidies?: SubsidyRecord[]): FinanceSnapshot {
  // 재무 화면(/finance)과 같은 값으로 계산한다: 지원제도에서 넘긴 지원금이 있으면 저장된 연동값보다 우선 (useFinance와 같은 규칙, 2026-12-05)
  const integrations: IntegrationData = { ...state.integrations, subsidies: subsidies ?? state.integrations.subsidies }
  const summary = calculateFinance(state.profile, state.inputs, integrations)
  const entered =
    [...summary.assetItems, ...summary.expenseItems].some((line) => line.status !== 'empty') ||
    summary.remainingLoan !== null
  const asOfDate = state.inputs.cashFlow?.asOfDate ?? todayInSeoul()
  const events = buildCashFlowEvents(summary, state.inputs, { asOfDate, integrations })
  const simulation = simulateCashFlow(events, startBalanceOf(summary), asOfDate)
  return { summary, entered, balances: simulation.points.map((point) => point.balance) }
}

/**
 * 재무·세금 시뮬레이터에 저장된 값으로 계산한 정산 요약. 저장값이 없으면 null
 * @param subsidies 지원제도에서 넘긴 지원금 (재무 화면 /finance와 같은 값, FinanceWithSupport). 없으면 저장된 연동값
 */
export function useFinanceSnapshot(subsidies?: SubsidyRecord[]): Loadable<FinanceSnapshot | null> {
  const [state, setState] = useState<Loadable<FinanceState | null>>('loading')
  useEffect(() => {
    let alive = true
    const repository = createLocalStorageRepository()
    const load = () =>
      repository
        .load()
        .then((state) => {
          if (alive) setState(state)
        })
        .catch(() => {
          if (alive) setState(null)
        })
    load()
    // 재무 저장소는 변경 알림이 없어서, 다른 탭에서 저장소가 바뀌면 다시 읽는다
    window.addEventListener('storage', load)
    return () => {
      alive = false
      window.removeEventListener('storage', load)
    }
  }, [])
  return useMemo(() => (state === 'loading' || state === null ? state : toSnapshot(state, subsidies)), [state, subsidies])
}

/** 캘린더에서 직접 추가한 개인 일정 (로드맵 할 일은 useRoadmapView로 따로 만든다) */
export function usePersonalSchedules(): Loadable<PersonalSchedule[]> {
  const [rows, setRows] = useState<Loadable<PersonalSchedule[]>>('loading')
  useEffect(() => {
    let alive = true
    const load = () =>
      schedules
        .list()
        .then((list) => {
          if (alive) setRows(list)
        })
        // 저장값이 손상됐으면 대시보드에서는 개인 일정 없이 보여 준다 (고치는 안내는 캘린더 화면이 한다)
        .catch(() => {
          if (alive) setRows([])
        })
    load()
    const unsubscribe = subscribeSchedules(load)
    return () => {
      alive = false
      unsubscribe()
    }
  }, [])
  return rows
}

/** 물품 정리(사진) 작업 상태. 작업이 없으면 null */
export function useDisposalSession(): Loadable<DisposalSession | null> {
  const [session, setSession] = useState<Loadable<DisposalSession | null>>('loading')
  useEffect(() => {
    const load = () => setSession(loadSession())
    load()
    return subscribeDisposal(load)
  }, [])
  return session
}

export interface RecentPosts {
  posts: Post[]
  /** 읽어 온 시각 ('2시간 전' 같은 상대 시각의 기준) */
  loadedAt: Date
}

/** 커뮤니티 최근 글 (최신 순 limit개) */
export function useRecentPosts(limit: number): Loadable<RecentPosts> {
  const [posts, setPosts] = useState<Loadable<RecentPosts>>('loading')
  useEffect(() => {
    let alive = true
    const load = () =>
      previewCommunity
        .list()
        .then((list) => {
          if (alive) setPosts({ posts: list.slice(0, limit), loadedAt: new Date() })
        })
        .catch(() => {
          if (alive) setPosts({ posts: [], loadedAt: new Date() })
        })
    load()
    const unsubscribe = subscribeCommunity(load)
    return () => {
      alive = false
      unsubscribe()
    }
  }, [limit])
  return posts
}
