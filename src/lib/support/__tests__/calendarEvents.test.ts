import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Diagnosis } from '@/lib/shared/diagnosis'
import { createMockDiagnosis } from '@/lib/shared/diagnosis/mockDiagnosis'
import type { SupportProgram } from '../data/types'
import {
  calendarSyncMarker,
  getSupportCalendarEvents,
  programCalendarEvents,
  toCalendarScheduleInput,
} from '../logic/calendarEvents'
import { matchProgram } from '../logic/match'
import {
  SUPPORT_CALENDAR_STORAGE_KEY,
  getStoredSupportCalendarEvents,
  saveSupportCalendarEvents,
} from '../store/calendarEventsStore'

const TODAY = '2026-11-18'
const noHolidays: ReadonlySet<string> = new Set()
/** 폐업 예정일 2027-02-18(목), 고용보험 '아니오' */
const diagnosis = (patch: Partial<Diagnosis> = {}): Diagnosis => ({ ...createMockDiagnosis(TODAY), closureDate: '2027-02-18', ...patch })

function program(patch: Partial<SupportProgram> = {}): SupportProgram {
  return {
    id: 'subsidy',
    name: '시험 지원',
    provider: '시험 기관',
    category: 'closure',
    rules: [],
    unmappedConditions: [],
    benefit: { summary: '-', maxAmount: null, perPyeong: null },
    timing: {
      stageId: 'decide',
      title: '시험 지원 신청하기',
      deadlineRule: { base: 'closureDate', kind: 'offsetDays', value: -45, shift: 'backward', recommended: true },
    },
    apply: { where: '-', url: 'https://example.com', steps: [], documents: [] },
    recruitPeriod: { start: '2026-11-01', end: '2026-12-31' },
    basis: { asOf: TODAY, sourceUrl: 'https://example.com', sourceTitle: '-' },
    origin: 'manual',
    ...patch,
  }
}

const eventsOf = (p: SupportProgram, d = diagnosis(), holidays = noHolidays) =>
  programCalendarEvents(p, matchProgram(p, d, {}, TODAY), d, TODAY, holidays)

describe('programCalendarEvents', () => {
  it('신청 마감일(공용 마감일 계산)과 모집 종료일을 이벤트로 만든다', () => {
    expect(eventsOf(program())).toEqual([
      {
        id: 'support:subsidy:deadline',
        title: '시험 지원 신청 권장일',
        date: '2027-01-04', // 2027-02-18 - 45일
        source: 'supportMatching',
        url: '/support#sp-subsidy',
        kind: 'deadline',
        programId: 'subsidy',
      },
      {
        id: 'support:subsidy:recruit-end',
        title: '시험 지원 모집 마감',
        date: '2026-12-31',
        source: 'supportMatching',
        url: '/support#sp-subsidy',
        kind: 'recruitEnd',
        programId: 'subsidy',
      },
    ])
  })

  it("법정 기한은 '신청 마감', '확인 필요'는 제목 앞에 (확인 필요)", () => {
    const strict = program({
      unmappedConditions: ['직접 확인'],
      timing: { stageId: 'after', title: '-', deadlineRule: { base: 'closureDate', kind: 'offsetDays', value: 30, shift: 'forward' } },
    })
    expect(eventsOf(strict)[0].title).toBe('(확인 필요) 시험 지원 신청 마감')
  })

  it('주말·공휴일이면 마감 규칙의 방향대로 옮긴 날짜를 쓴다', () => {
    const saturday = program({
      recruitPeriod: undefined,
      timing: { stageId: 'decide', title: '-', deadlineRule: { base: 'closureDate', kind: 'offsetDays', value: 0, shift: 'forward' } },
    })
    // 2027-02-20(토) → 다음 영업일 2027-02-22(월)
    expect(eventsOf(saturday, diagnosis({ closureDate: '2027-02-20' }))[0].date).toBe('2027-02-22')
  })

  it('오늘 이전 날짜와 마감 규칙·모집 기간이 없는 제도는 이벤트가 없다', () => {
    expect(eventsOf(program(), diagnosis({ closureDate: '2026-12-01' })).map((e) => e.kind)).toEqual(['recruitEnd']) // 권장일 10/17은 지남
    expect(eventsOf(program({ recruitPeriod: undefined, timing: { stageId: 'decide', title: '-' } }))).toEqual([])
  })
})

describe('getSupportCalendarEvents', () => {
  const eligible = program({ id: 'a' })
  const notEligible = program({ id: 'b', rules: [{ id: 'l', field: 'isLeased', op: 'eq', value: false, label: '-' }] })
  const ended = program({ id: 'c', recruitPeriod: { start: '2026-01-01', end: '2026-11-17' } })

  it("'받을 수 있음'·'확인 필요' 제도만, 날짜순", () => {
    const events = getSupportCalendarEvents(diagnosis(), {}, TODAY, [eligible, notEligible, ended])
    expect(events.map((e) => e.id)).toEqual(['support:a:recruit-end', 'support:a:deadline'])
  })

  it('실제 데이터: 고용보험 가입자는 실업급여 마감(폐업일 + 12개월)이 들어간다', () => {
    const insured = diagnosis({ enrollmentAnswers: { yellowUmbrella: 'yes', selfEmployedInsurance: 'yes' } })
    const event = getSupportCalendarEvents(insured, {}, TODAY).find((e) => e.programId === 'self-employed-unemployment-benefit')
    expect(event).toMatchObject({ title: '(확인 필요) 자영업자 고용보험 실업급여 신청 마감', date: '2028-02-18', kind: 'deadline' })
    // 미가입이면 해당 없음 → 이벤트도 없음
    expect(getSupportCalendarEvents(diagnosis(), {}, TODAY).some((e) => e.programId === 'self-employed-unemployment-benefit')).toBe(false)
  })
})

describe('toCalendarScheduleInput (캘린더 schedules.create 형식)', () => {
  const [event] = eventsOf(program())

  it('지원·상담 종류, 중요 일정, 설명에 상세 링크와 중복 확인 표시', () => {
    expect(toCalendarScheduleInput(event, 'http://localhost:3000')).toEqual({
      title: '시험 지원 신청 권장일',
      date: '2027-01-04',
      description: '지원제도 매칭에서 가져온 일정이에요.\n자세히 보기: http://localhost:3000/support#sp-subsidy\n[support:subsidy:deadline]',
      category: 'support',
      completed: false,
      is_important: true,
    })
    expect(toCalendarScheduleInput(event).description).toContain(calendarSyncMarker(event.id))
  })

  it('캘린더 제한(제목 100자, 설명 2,000자)을 지킨다', () => {
    const long = toCalendarScheduleInput({ ...event, title: '가'.repeat(150) })
    expect(long.title).toHaveLength(100)
    expect(long.title.endsWith('…')).toBe(true)
    expect(long.description.length).toBeLessThanOrEqual(2000)
  })
})

describe('캘린더 이벤트 저장소', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('서버(localStorage 없음)에서는 저장을 건너뛰고 읽으면 빈 배열', () => {
    expect(() => saveSupportCalendarEvents([])).not.toThrow()
    expect(getStoredSupportCalendarEvents()).toEqual([])
  })

  it(`'${SUPPORT_CALENDAR_STORAGE_KEY}'에 저장하고, 같은 값이면 다시 쓰지 않는다. 손상된 항목은 거른다`, () => {
    const data = new Map<string, string>()
    const setItem = vi.fn((k: string, v: string) => void data.set(k, v))
    vi.stubGlobal('localStorage', { getItem: (k: string) => data.get(k) ?? null, setItem })
    const events = eventsOf(program())
    saveSupportCalendarEvents(events)
    saveSupportCalendarEvents(events)
    expect(setItem).toHaveBeenCalledOnce()
    expect(getStoredSupportCalendarEvents()).toEqual(events)
    data.set(SUPPORT_CALENDAR_STORAGE_KEY, JSON.stringify([events[0], { id: 1 }, null]))
    expect(getStoredSupportCalendarEvents()).toEqual([events[0]])
  })
})

describe('getSupportCalendarEvents: 사용자가 확정한 제도', () => {
  it("확정한 '확인 필요' 제도는 제목 앞에 '(확인 필요)'를 붙이지 않는다", () => {
    const p = program({ unmappedConditions: ['직접 확인할 조건'] })
    const before = getSupportCalendarEvents(diagnosis(), {}, TODAY, [p])
    const after = getSupportCalendarEvents(diagnosis(), {}, TODAY, [p], ['subsidy'])
    expect(before.map((e) => e.title)).toEqual(['(확인 필요) 시험 지원 모집 마감', '(확인 필요) 시험 지원 신청 권장일'])
    expect(after.map((e) => e.title)).toEqual(['시험 지원 모집 마감', '시험 지원 신청 권장일'])
  })
})
