import { describe, expect, it } from 'vitest'
import { createLocalRepository as createScheduleRepository } from '@/lib/calendar'
import { decodeDatabase } from '@/lib/community/local'
import { calculateFinance } from '@/lib/finance'
import { sanitizeState } from '@/lib/finance/services/financeStorage'
import { buildCashFlowEvents, simulateCashFlow, startBalanceOf } from '@/lib/finance/utils/cashFlow'
import { buildDefaultRoadmap } from '@/lib/roadmap'
import { sanitizeProgress } from '@/lib/roadmap/logic/progress'
import { calculateDeadline, getHolidays } from '@/lib/shared/deadline'
import {
  DEMO_BASE_DATE,
  DEMO_DIAGNOSIS,
  DEMO_SCHEDULES,
  buildDemoCommunity,
  buildDemoFinanceState,
  buildDemoRoadmapProgress,
} from '../demo/scenario'

/** 발표용 가상 사례(볕들카페)가 각 기능의 저장 형식에 맞고, 발표에서 보여 줄 값이 나오는지 */

function deadlineOf(itemId: string) {
  const item = buildDefaultRoadmap(DEMO_DIAGNOSIS).flatMap((group) => group.items).find((entry) => entry.id === itemId)
  return item?.deadlineRule ? calculateDeadline(item.deadlineRule, DEMO_DIAGNOSIS, getHolidays())?.date : null
}

describe('가상 사례 — 로드맵', () => {
  it('저장 형식 검사를 통과하고 진행 상태가 파일과 같다', () => {
    const progress = buildDemoRoadmapProgress()
    expect(sanitizeProgress(progress)).toEqual(progress)
    expect(progress['decide.check-finances']).toMatchObject({ status: 'done' })
    expect(progress['decide.check-finances'].checked).toHaveLength(4)
    expect(progress['decide.check-loans']).toMatchObject({ status: 'doing' })
    expect(progress['decide.check-loans'].checked).toHaveLength(2)
    expect(progress['disposal.used-oil'].status).toBe('skipped')
    // 순서 경고 시연용으로 비워 둔 항목
    expect(progress['demolition.apply-support']).toBeUndefined()
    expect(progress['demolition.contract']).toBeUndefined()
  })

  it('마감일이 파일의 확인용 날짜와 같다', () => {
    expect(deadlineOf('lease.notify-landlord')).toBe('2027-01-29')
    expect(deadlineOf('staff.dismissal-notice')).toBe('2027-01-27')
    expect(deadlineOf('staff.final-pay')).toBe('2027-03-12')
    expect(deadlineOf('staff.withholding')).toBe('2027-03-10')
    expect(deadlineOf('report.business-closure')).toBe('2027-02-26')
    expect(deadlineOf('tax.vat-final')).toBe('2027-03-25')
    expect(deadlineOf('tax.income-tax')).toBe('2028-05-31')
  })
})

describe('가상 사례 — 재무', () => {
  it('저장 형식 검사를 통과한다', () => {
    const state = buildDemoFinanceState()
    expect(sanitizeState(JSON.parse(JSON.stringify(state)))).toEqual(state)
  })

  it('3월 25일에 자금이 부족해지고 3월 31일 보증금으로 해소된다', () => {
    const state = buildDemoFinanceState()
    const summary = calculateFinance(state.profile, state.inputs, state.integrations)
    const events = buildCashFlowEvents(summary, state.inputs, { asOfDate: DEMO_BASE_DATE, integrations: state.integrations })
    const simulation = simulateCashFlow(events, startBalanceOf(summary), DEMO_BASE_DATE)
    expect(startBalanceOf(summary)).toBe(8_500_000)
    expect(simulation.firstShortageDate).toBe('2027-03-25')
    expect(simulation.shortageRanges).toEqual([{ start: '2027-03-25', end: '2027-03-31' }])
    expect(simulation.maxShortage).toBe(3_140_000)
    expect(summary.remainingLoan).toBe(20_000_000)
    // 날짜 미정(외상값·위약금)과 확정 전 지원금은 그래프에서 빠진다
    expect(simulation.excluded.map((event) => event.sourceId).sort()).toEqual(['contractPenalty', 'receivables', 'subsidyPotential'])
  })
})

describe('가상 사례 — 캘린더·커뮤니티', () => {
  it('직접 등록한 일정 8개 (개인적인 일정 포함), 캘린더 저장 형식 제한 안', () => {
    expect(DEMO_SCHEDULES.map((row) => [row.date, row.category, row.is_important])).toEqual([
      ['2026-12-10', 'finance', true],
      ['2026-12-18', 'support', false],
      ['2026-12-24', 'other', false],
      ['2027-01-03', 'other', false],
      ['2027-01-08', 'admin', true],
      ['2027-02-15', 'other', false],
      ['2027-02-22', 'other', true],
      ['2027-02-27', 'other', false],
    ])
    expect(DEMO_SCHEDULES.map((row) => row.title)).toContain('알바생 무현이 퇴사 선물 준비')
    for (const row of DEMO_SCHEDULES) {
      expect(row.title.length).toBeLessThanOrEqual(100)
      expect(row.description.length).toBeLessThanOrEqual(2000)
    }
  })

  it('캘린더 저장소가 그대로 읽는다', async () => {
    const raw = JSON.stringify(DEMO_SCHEDULES)
    const repository = createScheduleRepository({ getItem: () => raw, setItem: () => {} })
    expect(await repository.read()).toEqual(DEMO_SCHEDULES)
  })

  it('로컬 커뮤니티 저장 형식 검사를 통과하고 건너뛰는 항목이 없다', () => {
    const community = buildDemoCommunity()
    const { db, skipped } = decodeDatabase(JSON.stringify(community))
    expect(skipped).toBe(0)
    expect(db.posts).toHaveLength(6)
    expect(db.comments).toHaveLength(8)
    expect(db.posts.map((post) => [post.category, post.status])).toEqual([
      ['sale', 'open'],
      ['sale', 'closed'],
      ['buy', 'open'],
      ['qa', null],
      ['qa', null],
      ['free', null],
    ])
  })
})
