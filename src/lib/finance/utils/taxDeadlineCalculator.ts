import { TAX_RULES } from '../data/taxRules'
import type { BusinessProfile } from '../types/finance'
import type { CalendarEvent } from '../types/integrations'
import type { TaxChecklistState, TaxDeadline, TaxFiling, TaxFilingId } from '../types/tax'
import { formatDateKo } from './format'
import { adjustForHolidays, parseISODate, toISODate } from './holidays'

const HOLIDAY_NOTE = '주말·양력 고정 공휴일만 보정했습니다. 음력 공휴일·대체공휴일은 홈택스에서 확인하세요.'

/** 기본 법정기한 + 휴일 보정 결과로 TaxDeadline 생성 */
function buildDeadline(
  statutoryDate: string,
  baseNote: string,
  extraHolidays: readonly string[],
  periodStart: string | null = null,
): TaxDeadline {
  const adj = adjustForHolidays(statutoryDate, extraHolidays)
  return {
    statutoryDate,
    adjustedDate: adj.date,
    periodStart,
    kind: adj.shifted ? 'adjusted' : 'statutory',
    note: adj.shifted
      ? `${baseNote} 기본 법정기한(${formatDateKo(statutoryDate)})이 휴일이어서 다음 영업일로 보정했습니다. ${HOLIDAY_NOTE}`
      : `${baseNote} ${HOLIDAY_NOTE}`,
  }
}

function undetermined(note: string): TaxDeadline {
  return { statutoryDate: null, adjustedDate: null, periodStart: null, kind: 'undetermined', note }
}

/**
 * 폐업 부가가치세 확정신고 기본 법정기한:
 * 폐업일이 속하는 달의 다음 달 25일. (12월 폐업 → 다음 해 1월 25일)
 */
export function vatClosureStatutoryDate(closureDate: string): string | null {
  const d = parseISODate(closureDate)
  if (!d) return null
  const nextMonth = d.month === 12 ? 1 : d.month + 1
  const year = d.month === 12 ? d.year + 1 : d.year
  return toISODate(year, nextMonth, 25)
}

/** 종합소득세: 폐업한 해의 다음 해 5월 1일 ~ 5월 31일 (원칙) */
export function globalIncomeTaxPeriod(closureDate: string): { start: string; end: string } | null {
  const d = parseISODate(closureDate)
  if (!d) return null
  return { start: toISODate(d.year + 1, 5, 1), end: toISODate(d.year + 1, 5, 31) }
}

export interface TaxScheduleOptions {
  /** 검증된 공휴일 데이터(YYYY-MM-DD). 음력·대체공휴일 등 */
  extraHolidays?: readonly string[]
}

/** 사업장 정보에 맞는 세금 신고 목록 생성 */
export function buildTaxFilings(profile: BusinessProfile, options: TaxScheduleOptions = {}): TaxFiling[] {
  const extra = options.extraHolidays ?? []
  const closure = profile.closureDate && parseISODate(profile.closureDate) ? profile.closureDate : null
  const noDate = undetermined('폐업 예정일을 입력하면 기본 법정기한을 계산합니다.')
  const filings: TaxFiling[] = []

  const push = (id: TaxFilingId, deadline: TaxDeadline, reviewReason?: string) => {
    filings.push({ ...TAX_RULES[id], deadline, reviewRequired: !!reviewReason, reviewReason })
  }

  push('businessClosureReport', undetermined('폐업 시 신고합니다. 세부 기한은 공식 자료를 확인하세요.'))

  // 부가가치세
  if (profile.taxType === 'exempt') {
    push(
      'exemptBusinessReport',
      undetermined('면세사업자 신고 기한은 공식 자료 확인이 필요합니다.'),
      '면세사업자는 부가가치세 규칙이 다르게 적용됩니다.',
    )
  } else {
    const vatDate = closure ? vatClosureStatutoryDate(closure) : null
    const deadline = vatDate
      ? buildDeadline(vatDate, '폐업일이 속하는 달의 다음 달 25일 (기본 법정기한).', extra)
      : noDate
    let reason: string | undefined
    if (profile.taxType === 'unknown') reason = '과세유형(일반/간이)을 확인해야 정확한 안내가 가능합니다.'
    else if (profile.businessType === 'corporation') reason = '법인사업자는 신고 방식이 다를 수 있어 별도 검토가 필요합니다.'
    push('vatClosureReturn', deadline, reason)

    if (profile.taxType === 'general' || profile.taxType === 'unknown') {
      push('remainingGoodsVat', deadline.kind === 'undetermined' ? noDate : { ...deadline, note: '부가가치세 폐업 확정신고 시 함께 검토합니다. ' + deadline.note })
    } else {
      push(
        'remainingGoodsVat',
        undetermined('부가가치세 폐업 확정신고 시 함께 검토합니다.'),
        '간이과세자의 잔존재화 처리 방식은 공식 자료 확인이 필요합니다.',
      )
    }
  }

  // 소득세 / 법인세
  if (profile.businessType === 'individual') {
    const period = closure ? globalIncomeTaxPeriod(closure) : null
    push(
      'globalIncomeTax',
      period
        ? buildDeadline(period.end, '폐업한 해의 다음 해 5월 신고 기간 (원칙).', extra, period.start)
        : noDate,
    )
  } else {
    push('corporateTax', undetermined('법인 신고 일정은 계산하지 않습니다.'), '법인사업자는 세무 전문가 검토가 필요합니다.')
  }

  // 원천세 (직원 있음 또는 미선택 시 안내)
  if (profile.hasEmployees !== false) {
    push(
      'withholdingTax',
      undetermined('지급 시기·소득 종류·신고 특례에 따라 달라 날짜를 단정하지 않습니다.'),
      profile.hasEmployees === null ? '직원 유무를 선택하면 해당 여부를 확정합니다.' : undefined,
    )
  }

  return filings
}

/** 날짜가 있는 신고를 기한 순으로 정렬 (날짜 미정은 뒤로) */
export function sortByDeadline(filings: TaxFiling[]): TaxFiling[] {
  return [...filings].sort((a, b) => {
    const da = a.deadline.adjustedDate
    const db = b.deadline.adjustedDate
    if (da && db) return da.localeCompare(db)
    if (da) return -1
    if (db) return 1
    return 0
  })
}

/** 오늘 기준 남은 일수 (음수 = 지남) */
export function daysUntil(iso: string, today: Date = new Date()): number {
  const d = parseISODate(iso)!
  const target = Date.UTC(d.year, d.month - 1, d.day)
  const base = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.round((target - base) / 86_400_000)
}

/** 캘린더 모듈(희선)로 전달할 일정 데이터 */
export function toCalendarEvents(filings: TaxFiling[], checklist: TaxChecklistState): CalendarEvent[] {
  return filings.map((f) => ({
    id: `finance-tax-${f.id}`,
    title: f.name,
    date: f.deadline.adjustedDate,
    description: f.deadline.note,
    completed: !!checklist[f.id],
    sourceUrl: f.links[0]?.url ?? 'https://www.nts.go.kr',
    dateKind: f.deadline.kind,
    origin: 'finance-tax',
  }))
}
