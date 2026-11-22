/**
 * AI 구조화 공고(announcements.structured.json) → 판정용 지원제도 목록 (순수 함수).
 *
 * - parseStructuredFile: 파일 내용을 검사해 쓸 수 있는 항목만 남긴다. 파일이 없거나 비었거나 모양이 달라도 빈 목록
 * - mergePrograms: 직접 입력한 제도(SUPPORT_PROGRAMS)와 합친다.
 *   같은 사업이 양쪽에 있으면(예: 희망리턴패키지) 직접 입력 데이터를 우선하고, 공고는 그 제도의 '최신 공고' 링크로만 붙인다.
 *
 * 파일을 읽는 부분(fs)은 서버 전용 src/lib/support/server/loadStructuredPrograms.ts에 있다.
 */
import { ROADMAP_ITEM_IDS } from '@/lib/roadmap'
import { ALLOWED_FIELDS, type EligibilityRule, type SupportProgram } from '../data/types'
import { SUPPORT_CATEGORIES } from './aiStructure'

/** 판정에 넣는 구조화 공고 하나 (저장 파일의 항목에서 화면에 필요한 것만) */
export interface StructuredProgramEntry {
  /** 기업마당 공고 ID (pblancId) */
  announcementId: string
  /** origin 'ai-structured', needsReview true */
  program: SupportProgram
}

/** 직접 입력한 제도에 붙이는 최신 공고 링크 */
export interface AnnouncementLink {
  announcementId: string
  /** 공고 제목 */
  title: string
  /** 공고 원문 주소 */
  url: string
  /** 구조화한 날짜 (YYYY-MM-DD) */
  asOf: string
}

export interface MergedPrograms {
  /** 판정할 제도: 직접 입력한 제도 → 겹치지 않는 구조화 공고 순 */
  programs: SupportProgram[]
  /** 직접 입력한 제도 ID → 같은 사업의 최신 공고 링크 */
  latestLinks: Record<string, AnnouncementLink[]>
  /** 기업마당 공고 ID → 그 공고의 판정을 보여 줄 제도 ID (구조화 공고 자체, 또는 겹친 직접 입력 제도) */
  announcementPrograms: Record<string, string[]>
}

/* ───────── 파일 검사 ───────── */

const DATE = /^\d{4}-\d{2}-\d{2}$/
const STAGE_IDS = new Set(ROADMAP_ITEM_IDS.map((id) => id.split('.')[0]))

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const isText = (v: unknown): v is string => isStr(v) && v.trim().length > 0
const isStrList = (v: unknown): v is string[] => Array.isArray(v) && v.every(isStr)
const isScalar = (v: unknown) => isStr(v) || (typeof v === 'number' && Number.isFinite(v)) || typeof v === 'boolean'
const isAmount = (v: unknown) => v === null || (typeof v === 'number' && Number.isFinite(v) && v >= 0)
const isDate = (v: unknown): v is string => isStr(v) && DATE.test(v)

function isRule(raw: unknown): raw is EligibilityRule {
  if (!isObj(raw) || !isText(raw.id) || !isText(raw.label)) return false
  if (!(ALLOWED_FIELDS as readonly unknown[]).includes(raw.field)) return false
  const { value } = raw
  switch (raw.op) {
    case 'eq':
    case 'neq':
      return isScalar(value)
    case 'gte':
    case 'lte':
      return typeof value === 'number' && Number.isFinite(value)
    case 'in':
      return Array.isArray(value) && value.length > 0 && value.every(isScalar)
    case 'exists':
      return typeof value === 'boolean'
    default:
      return false
  }
}

/** 저장된 SupportProgram 모양 검사. 틀린 곳이 있으면 이유, 맞으면 null */
function programProblem(p: Record<string, unknown>): string | null {
  if (!isText(p.id) || !isText(p.name) || !isStr(p.provider)) return 'id·name·provider'
  if (!(SUPPORT_CATEGORIES as readonly unknown[]).includes(p.category)) return 'category'
  if (!Array.isArray(p.rules) || !p.rules.every(isRule)) return 'rules'
  if (!isStrList(p.unmappedConditions)) return 'unmappedConditions'
  const { benefit, timing, apply, basis, recruitPeriod } = p
  if (!isObj(benefit) || !isStr(benefit.summary) || !isAmount(benefit.maxAmount) || !isAmount(benefit.perPyeong))
    return 'benefit'
  if (!isObj(timing) || !isStr(timing.stageId) || !STAGE_IDS.has(timing.stageId) || !isText(timing.title)) return 'timing'
  if (!isObj(apply) || !isStr(apply.where) || !isStr(apply.url) || !isStrList(apply.steps) || !isStrList(apply.documents))
    return 'apply'
  if (!isObj(basis) || !isDate(basis.asOf) || !isStr(basis.sourceUrl) || !basis.sourceUrl.startsWith('https://'))
    return 'basis(원문 링크)'
  if (!isStr(basis.sourceTitle)) return 'basis.sourceTitle'
  if (recruitPeriod !== undefined && !(isObj(recruitPeriod) && isDate(recruitPeriod.start) && isDate(recruitPeriod.end)))
    return 'recruitPeriod'
  if (p.recruitNote !== undefined && !isStr(p.recruitNote)) return 'recruitNote'
  if (p.region !== undefined && !isStr(p.region)) return 'region'
  return null
}

export interface ParsedStructuredFile {
  items: StructuredProgramEntry[]
  /** 버린 항목과 이유 (개발용 로그) */
  skipped: string[]
}

/**
 * announcements.structured.json 내용 → 판정에 넣을 항목.
 * 파일이 없거나(undefined) 비었거나 모양이 다르면 빈 목록. 모양이 틀린 항목은 그 항목만 버린다.
 * 사람이 검토하기 전이므로 origin 'ai-structured', needsReview true로 고정한다.
 */
export function parseStructuredFile(raw: unknown): ParsedStructuredFile {
  const skipped: string[] = []
  if (!isObj(raw) || !Array.isArray(raw.items)) return { items: [], skipped }
  if (raw.version !== 1) return { items: [], skipped: [`지원하지 않는 파일 버전: ${String(raw.version)}`] }

  const items: StructuredProgramEntry[] = []
  const seenIds = new Set<string>()
  raw.items.forEach((item, index) => {
    const where = `items[${index}]`
    if (!isObj(item) || !isText(item.announcementId) || !isObj(item.program)) {
      skipped.push(`${where}: announcementId·program 없음`)
      return
    }
    const problem = programProblem(item.program)
    if (problem) {
      skipped.push(`${where} (${item.announcementId}): program.${problem} 형식 불일치`)
      return
    }
    const program = item.program as unknown as SupportProgram
    if (seenIds.has(program.id)) {
      skipped.push(`${where} (${item.announcementId}): 제도 ID 중복 ${program.id}`)
      return
    }
    seenIds.add(program.id)
    items.push({ announcementId: item.announcementId, program: { ...program, origin: 'ai-structured', needsReview: true } })
  })
  return { items, skipped }
}

/* ───────── 직접 입력 데이터와 합치기 ───────── */

const squash = (text: string) => text.replace(/\s+/g, '')

/** 직접 입력한 제도의 근거 주소에 적힌 기업마당 공고 ID (pblancId=...) */
function pblancIdOf(url: string): string | null {
  return /[?&]pblancId=([^&#]+)/.exec(url)?.[1] ?? null
}

/**
 * 구조화 공고가 직접 입력한 제도와 같은 사업인지.
 * - 근거 주소(basis.sourceUrl)가 같거나
 * - 직접 입력 제도의 근거 주소가 같은 기업마당 공고(pblancId)이거나
 * - 공고 제목·사업 이름에 그 제도의 announcementKeywords 묶음 하나의 말이 모두 들어 있으면
 */
export function isSameProgram(manual: SupportProgram, entry: StructuredProgramEntry): boolean {
  if (manual.basis.sourceUrl === entry.program.basis.sourceUrl) return true
  if (pblancIdOf(manual.basis.sourceUrl) === entry.announcementId) return true
  const haystack = squash(`${entry.program.name}\n${entry.program.basis.sourceTitle}`)
  return (manual.announcementKeywords ?? []).some(
    (words) => words.length > 0 && words.every((word) => haystack.includes(squash(word))),
  )
}

/**
 * 직접 입력한 제도와 구조화 공고를 합친다.
 * 같은 사업이면 직접 입력 데이터를 판정에 쓰고, 공고는 그 제도의 최신 공고 링크로만 붙인다
 * (공고 하나가 여러 제도와 겹치면 모두에 붙인다 — 예: 원스톱폐업지원 공고 → 철거비·컨설팅).
 */
export function mergePrograms(
  manualPrograms: readonly SupportProgram[],
  structured: readonly StructuredProgramEntry[],
): MergedPrograms {
  const programs = [...manualPrograms]
  const latestLinks: Record<string, AnnouncementLink[]> = {}
  const announcementPrograms: Record<string, string[]> = {}
  const usedIds = new Set(manualPrograms.map((p) => p.id))

  for (const entry of structured) {
    const same = manualPrograms.filter((manual) => isSameProgram(manual, entry))
    if (same.length > 0) {
      const link: AnnouncementLink = {
        announcementId: entry.announcementId,
        title: entry.program.basis.sourceTitle || entry.program.name,
        url: entry.program.basis.sourceUrl,
        asOf: entry.program.basis.asOf,
      }
      for (const manual of same) (latestLinks[manual.id] ??= []).push(link)
      announcementPrograms[entry.announcementId] = same.map((p) => p.id)
      continue
    }
    if (usedIds.has(entry.program.id)) continue
    usedIds.add(entry.program.id)
    programs.push(entry.program)
    announcementPrograms[entry.announcementId] = [entry.program.id]
  }
  return { programs, latestLinks, announcementPrograms }
}
