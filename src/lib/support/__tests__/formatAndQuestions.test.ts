import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ProgramMatch } from '../data/types'
import { planExtraQuestions } from '../logic/extraQuestions'
import { formatKoreanDate, formatWon, groupDigits, withEulReul } from '../logic/format'
import {
  SUPPORT_CHECKLIST_STORAGE_KEY,
  getChecklist,
  subscribeChecklist,
  toggleChecklistItem,
  toggleSupportDocument,
} from '../store/checklistStore'

describe('표시 형식', () => {
  it('금액: 만 원 단위로 떨어지면 억·만 원, 아니면 원', () => {
    expect(formatWon(6_000_000)).toBe('600만 원')
    expect(formatWon(20_000_000)).toBe('2,000만 원')
    expect(formatWon(350_000)).toBe('35만 원')
    expect(formatWon(12_500)).toBe('12,500원')
    expect(formatWon(0)).toBe('0원')
    expect(formatWon(300_000_000)).toBe('3억 원')
    expect(formatWon(120_000_000)).toBe('1억 2,000만 원')
    expect(groupDigits(1234567.5)).toBe('1,234,567.5')
  })

  it('날짜와 을/를', () => {
    expect(formatKoreanDate('2026-01-09')).toBe('2026년 1월 9일')
    expect(withEulReul('연 매출')).toBe('연 매출을')
    expect(withEulReul('가입 여부')).toBe('가입 여부를')
    expect(withEulReul('ABC')).toBe('ABC를')
  })
})

describe('planExtraQuestions', () => {
  const match = (missingFields: ProgramMatch['missingFields']): ProgramMatch => ({
    programId: 'x',
    verdict: 'check',
    ruleResults: [],
    missingFields,
  })

  it("'확인 필요'에서 빠진 추가 질문만, 정해진 순서로 보여 준다", () => {
    const plan = planExtraQuestions([match(['annualSales']), match(['region', 'annualSales'])], {})
    expect(plan.extraFields).toEqual(['region', 'annualSales'])
    expect(plan.diagnosisFields).toEqual([])
  })

  it('이미 답한 질문은 계속 보여 준다 (답을 고칠 수 있게)', () => {
    expect(planExtraQuestions([], { closureStatus: 'closed' }).extraFields).toEqual(['closureStatus'])
  })

  it('진단 정보 항목(가입 여부 등)은 따로 모은다', () => {
    const plan = planExtraQuestions([match(['enrolledPrograms.yellowUmbrella', 'storeAreaPyeong'])], {})
    expect(plan).toEqual({ extraFields: ['storeAreaPyeong'], diagnosisFields: ['enrolledPrograms.yellowUmbrella'] })
  })

  it('필요한 질문이 없으면 비어 있다', () => {
    expect(planExtraQuestions([], {})).toEqual({ extraFields: [], diagnosisFields: [] })
  })
})

describe('준비 서류 체크 저장소', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('순수 함수: 켜고 끄고, 비면 제도 키를 지운다', () => {
    const once = toggleChecklistItem({}, 'p', '신분증')
    expect(once).toEqual({ p: ['신분증'] })
    expect(toggleChecklistItem(once, 'p', '신분증')).toEqual({})
  })

  it('서버(localStorage 없음)에서는 빈 값으로 읽고 오류가 나지 않는다', () => {
    expect(getChecklist()).toEqual({})
    expect(() => subscribeChecklist(() => {})()).not.toThrow()
  })

  it(`'${SUPPORT_CHECKLIST_STORAGE_KEY}' 키에 저장하고 구독자에게 알린다`, () => {
    const data = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    })
    const listener = vi.fn()
    const unsubscribe = subscribeChecklist(listener)
    toggleSupportDocument('p', '신분증')
    expect(JSON.parse(data.get(SUPPORT_CHECKLIST_STORAGE_KEY)!)).toEqual({ p: ['신분증'] })
    expect(getChecklist()).toEqual({ p: ['신분증'] })
    expect(listener).toHaveBeenCalledOnce()
    unsubscribe()
  })
})
