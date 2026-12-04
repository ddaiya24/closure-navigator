/**
 * 지원제도 신청 마감일 → 캘린더 이벤트 (순수 함수, 브라우저 API 없음).
 * 캘린더 폴더는 고치지 않고, 캘린더가 가져다 쓸 수 있는 형식과 변환 함수만 제공한다.
 */
import { calculateDeadline, getHolidays, todayString } from '@/lib/shared/deadline'
import type { Diagnosis } from '@/lib/shared/diagnosis'
import { SUPPORT_PROGRAMS } from '../data/programs'
import type { ProgramMatch, SupportExtraInfo, SupportProgram } from '../data/types'
import { applyConfirmed } from './confirmed'
import { matchAll } from './match'
import { supportDetailUrl } from './toRoadmapItems'

/**
 * 이벤트 종류
 * - deadline : 신청 마감일 (제도의 마감 규칙을 공용 마감일 계산 모듈로 계산, 휴일 보정 포함)
 * - recruitEnd: 공고 모집 종료일
 */
export type SupportCalendarEventKind = 'deadline' | 'recruitEnd'

export interface SupportCalendarEvent {
  /** 바뀌지 않는 ID: 'support:제도id:deadline' / 'support:제도id:recruit-end' */
  id: string
  title: string
  /** YYYY-MM-DD (시각 없는 로컬 날짜) */
  date: string
  source: 'supportMatching'
  /** 지원제도 상세 주소 (앱 안의 경로, 예: '/support#sp-hope-return-demolition') */
  url: string
  kind: SupportCalendarEventKind
  programId: string
}

const CHECK_PREFIX = '(확인 필요) '

/** 판정 결과 하나 → 이벤트 (오늘 이전 날짜는 뺀다) */
export function programCalendarEvents(
  program: SupportProgram,
  match: ProgramMatch,
  diagnosis: Diagnosis,
  today: string,
  holidays: ReadonlySet<string> = getHolidays(),
): SupportCalendarEvent[] {
  const prefix = match.verdict === 'check' ? CHECK_PREFIX : ''
  const base = { source: 'supportMatching' as const, url: supportDetailUrl(program.id), programId: program.id }
  const events: SupportCalendarEvent[] = []

  const rule = program.timing.deadlineRule
  const deadline = rule ? calculateDeadline(rule, diagnosis, holidays) : null
  if (rule && deadline) {
    events.push({
      ...base,
      id: `support:${program.id}:deadline`,
      title: `${prefix}${program.name} ${rule.recommended ? '신청 권장일' : '신청 마감'}`,
      date: deadline.date,
      kind: 'deadline',
    })
  }

  if (program.recruitPeriod) {
    events.push({
      ...base,
      id: `support:${program.id}:recruit-end`,
      title: `${prefix}${program.name} 모집 마감`,
      date: program.recruitPeriod.end,
      kind: 'recruitEnd',
    })
  }

  return events.filter((event) => event.date >= today)
}

/** '받을 수 있음'·'확인 필요' 판정 결과 → 이벤트 목록 (날짜순) */
export function toCalendarEvents(
  matches: readonly ProgramMatch[],
  programs: readonly SupportProgram[],
  diagnosis: Diagnosis,
  today: string,
): SupportCalendarEvent[] {
  const byId = new Map(programs.map((p) => [p.id, p]))
  const holidays = getHolidays()
  return matches
    .filter((m) => m.verdict === 'eligible' || m.verdict === 'check')
    .flatMap((m) => {
      const program = byId.get(m.programId)
      return program ? programCalendarEvents(program, m, diagnosis, today, holidays) : []
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
}

/**
 * 지원제도 신청 마감일·모집 종료일 이벤트 (캘린더 기능이 쓰는 공개 함수).
 * '받을 수 있음'·'확인 필요' 제도만, 오늘 이후 날짜만, 날짜순.
 * 사용자가 확정한 제도는 '받을 수 있음'처럼 제목 앞에 '(확인 필요)'를 붙이지 않는다.
 * @param today 오늘 (YYYY-MM-DD). 기본값은 기기의 오늘 날짜
 * @param confirmedIds 사용자가 '지원제도 확정'을 누른 제도 id
 */
export function getSupportCalendarEvents(
  diagnosis: Diagnosis,
  extraInfo: SupportExtraInfo = {},
  today: string = todayString(),
  programs: readonly SupportProgram[] = SUPPORT_PROGRAMS,
  confirmedIds: readonly string[] = [],
): SupportCalendarEvent[] {
  const groups = applyConfirmed(matchAll(programs, diagnosis, extraInfo, today), confirmedIds)
  return toCalendarEvents([...groups.eligible, ...groups.check], programs, diagnosis, today)
}

/* ───────── 캘린더 기능(feature/community-calendar)의 일정 형식으로 바꾸기 ───────── */

/**
 * 캘린더 schedules.create()의 입력 형식 (calendar/dist/js/schedule-store.js 기준, 2026-11-05 버전).
 * id·createdAt·updatedAt은 캘린더가 만든다.
 */
export interface CalendarScheduleInput {
  /** 1~100자 */
  title: string
  date: string
  /** 최대 2,000자 */
  description: string
  category: 'admin' | 'finance' | 'support' | 'other'
  completed: boolean
  is_important: boolean
}

const CALENDAR_TITLE_MAX = 100

/** 캘린더 일정 설명 끝에 붙이는 표시. 같은 이벤트를 두 번 등록하지 않도록 찾을 때 쓴다 */
export function calendarSyncMarker(eventId: string): string {
  return `[${eventId}]`
}

/**
 * 지원제도 이벤트 → 캘린더 일정 입력.
 * @param origin 캘린더가 다른 주소(포트)에서 열릴 때 상세 링크 앞에 붙일 주소 (예: 'http://localhost:3000')
 */
export function toCalendarScheduleInput(event: SupportCalendarEvent, origin = ''): CalendarScheduleInput {
  const title = event.title.length > CALENDAR_TITLE_MAX ? `${event.title.slice(0, CALENDAR_TITLE_MAX - 1)}…` : event.title
  return {
    title,
    date: event.date,
    description: `지원제도 매칭에서 가져온 일정이에요.\n자세히 보기: ${origin}${event.url}\n${calendarSyncMarker(event.id)}`,
    category: 'support',
    completed: false,
    is_important: true,
  }
}
