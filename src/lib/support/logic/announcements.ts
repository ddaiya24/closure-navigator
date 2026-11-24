/**
 * 기업마당 지원사업정보 API → 폐업 관련 최신 공고 (순수 함수 + 주입받은 fetch).
 * 서버 라우트(src/app/api/support/announcements/route.ts)에서만 호출한다. 인증키는 서버에서만 읽는다.
 *
 * 근거: 기업마당 > 활용정보 > 정책정보 개방 > 지원사업정보 API (https://www.bizinfo.go.kr/apiDetail.do?id=bizinfoApi,
 *       수정일 2025.10.22, 2026-11-18 확인)
 * - 요청: GET https://www.bizinfo.go.kr/uss/rss/bizinfoApi.do
 *   crtfcKey(인증키, 필수), dataType(rss/json), searchCnt(조회 건수, 0이면 전체), searchLclasId(분야 코드),
 *   hashtags(분야·지역 해시태그, 쉼표로 여러 개), pageUnit, pageIndex
 * - 응답(JSON 예시): { jsonArray: { ..., item: [{ pblancId, pblancNm, jrsdInsttNm, excInsttNm, bsnsSumryCn,
 *   reqstBeginEndDe: '20220727 ~ 20220930', pblancUrl, hashTags: '2022,금융,충북,…', … }] } }
 *
 * 2026-11-23 실제 키로 확인한 응답 (searchCnt 500 → 최근 약 3개월 등록분 500건, 응답 약 1MB)
 * - jsonArray가 바로 배열이다 (문서 예시의 jsonArray.item 아님)
 * - 접수 기간은 'YYYY-MM-DD ~ YYYY-MM-DD' 형식이다 (문서 예시는 'YYYYMMDD ~ YYYYMMDD'). 둘 다 읽는다
 * - 해시태그 필드 이름은 hashtags (소문자)
 *
 * 확인하지 못한 것 (추측하지 않음)
 * - 키워드 검색 파라미터가 문서에 없다 → 받아 온 공고를 제목·사업 개요에서 키워드로 거른다
 * - 실제 응답이 예시와 같은 모양인지 → jsonArray.item 배열과 jsonArray 배열 두 모양을 모두 받는다
 *   TODO: 인증키를 받아 처음 호출할 때 실제 응답 모양과 searchCnt 값을 확인할 것
 */

export const BIZINFO_API_URL = 'https://www.bizinfo.go.kr/uss/rss/bizinfoApi.do'

/**
 * 폐업 관련 공고를 고르는 키워드 — 공고 **제목**에 하나라도 있으면.
 * 2026-11-23 실제 응답 확인: '소상공인'을 넣거나 사업 개요까지 보면 카드수수료·판로 지원 같은 일반 사업과
 * '폐업자 제외' 문구가 있는 공고가 대부분이라(68건 중 66건) 제목만, 폐업·재기 관련 말만 본다.
 * - 띄어쓰기를 지우고 비교하면 '신소재 기반' → '신소재기반'처럼 엉뚱한 '재기'가 생기므로 지우지 않고,
 *   띄어 쓸 수 있는 말만 패턴으로 ('점포 철거' / '점포철거')
 * - '재기'는 낱말 첫머리일 때만 ('소재기업' 제외)
 */
export const ANNOUNCEMENT_KEYWORDS: readonly RegExp[] = [
  /폐업/,
  /(^|[^가-힣])재기/,
  /재창업/,
  /재도전/,
  /사업\s?정리/,
  /희망\s?리턴/,
  /점포\s?철거/,
  /원상\s?복구/,
]

/**
 * 한 번에 받아 올 공고 수. 문서상 0이면 전체 데이터라 너무 많을 수 있어 제한한다.
 * TODO: 실제 호출 후 최신 공고가 충분히 들어오는지 보고 조정
 */
export const BIZINFO_SEARCH_COUNT = 500

/** 하루 단위 캐시 (초) */
export const ANNOUNCEMENT_REVALIDATE_SECONDS = 60 * 60 * 24

/** 문서의 지역 해시태그 목록 (공고의 hashTags에서 지역을 찾는 데 쓴다) */
export const BIZINFO_REGION_TAGS = [
  '서울', '부산', '대구', '인천', '광주', '전남광주', '대전', '울산', '세종',
  '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주',
] as const

export interface Announcement {
  /** 공고 ID (pblancId) */
  id: string
  title: string
  /** 소관기관 (없으면 수행기관) */
  agency: string
  /** hashTags의 지역 (여러 개면 쉼표로). 지역 태그가 없으면 null */
  region: string | null
  /** 접수 시작일 (YYYY-MM-DD). 날짜로 적히지 않은 공고(예: 예산 소진 시)는 null */
  recruitStart: string | null
  recruitEnd: string | null
  /** 공고 원문 주소 */
  url: string
  /** 사업 개요 (HTML 태그를 뺀 글자) */
  bodyText: string
}

export type AnnouncementFailReason = 'missing-key' | 'network-error' | 'http-error' | 'invalid-response'

export type AnnouncementsResult =
  | { ok: true; items: Announcement[] }
  | { ok: false; reason: AnnouncementFailReason; items: [] }

type RawItem = Record<string, unknown>

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')

/** HTML 태그와 연속 공백을 정리한다 */
export function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim()
}

/** 'YYYYMMDD' 또는 'YYYY-MM-DD' → 'YYYY-MM-DD' (실제 있는 날짜만) */
function toDate(compact: string): string | null {
  const m = /^(\d{4})-?(\d{2})-?(\d{2})$/.exec(compact)
  if (!m) return null
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const date = new Date(Date.UTC(y, mo - 1, d))
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null
  return `${m[1]}-${m[2]}-${m[3]}`
}

/**
 * '2026-11-18 ~ 2026-11-25'(실제 응답) 또는 '20220727 ~ 20220930'(문서 예시) → { start, end }.
 * 형식이 다르면(예: '예산 소진시까지') null
 */
export function parseRecruitPeriod(value: string): { start: string | null; end: string | null } {
  const m = /^\s*(\d{4}-?\d{2}-?\d{2})\s*~\s*(\d{4}-?\d{2}-?\d{2})\s*$/.exec(value)
  if (!m) return { start: null, end: null }
  return { start: toDate(m[1]), end: toDate(m[2]) }
}

/** 응답에서 공고 배열을 꺼낸다 (문서 예시 모양 jsonArray.item, 또는 jsonArray가 바로 배열). 모양이 다르면 null */
export function extractItems(json: unknown): RawItem[] | null {
  if (typeof json !== 'object' || json === null) return null
  const root = (json as Record<string, unknown>).jsonArray
  const list = Array.isArray(root) ? root : typeof root === 'object' && root !== null ? (root as RawItem).item : undefined
  if (!Array.isArray(list)) return null
  return list.filter((x): x is RawItem => typeof x === 'object' && x !== null)
}

/** 공고 하나 정리. ID나 제목이 없으면 null */
export function normalizeItem(raw: RawItem): Announcement | null {
  const id = text(raw.pblancId) || text(raw.seq)
  const title = text(raw.pblancNm) || text(raw.title)
  if (!id || !title) return null
  const tags = text(raw.hashTags ?? raw.hashtags).split(',').map((t) => t.trim())
  const regions = tags.filter((t) => (BIZINFO_REGION_TAGS as readonly string[]).includes(t))
  const period = parseRecruitPeriod(text(raw.reqstBeginEndDe) || text(raw.reqstDt))
  return {
    id,
    title,
    agency: text(raw.jrsdInsttNm) || text(raw.author) || text(raw.excInsttNm),
    region: regions.length > 0 ? [...new Set(regions)].join(',') : null,
    recruitStart: period.start,
    recruitEnd: period.end,
    url: text(raw.pblancUrl) || text(raw.link),
    bodyText: stripHtml(text(raw.bsnsSumryCn) || text(raw.description)),
  }
}

/** 제목에 키워드(패턴)가 하나라도 있는지 */
export function matchesKeywords(a: Announcement, keywords: readonly RegExp[] = ANNOUNCEMENT_KEYWORDS): boolean {
  return keywords.some((k) => k.test(a.title))
}

/** 응답 → 키워드에 맞는 공고 (id 중복 제거, 먼저 나온 것 우선). 모양이 다르면 null */
export function normalizeAnnouncements(json: unknown, keywords: readonly RegExp[] = ANNOUNCEMENT_KEYWORDS): Announcement[] | null {
  const raw = extractItems(json)
  if (!raw) return null
  const byId = new Map<string, Announcement>()
  for (const item of raw) {
    const a = normalizeItem(item)
    if (a && !byId.has(a.id) && matchesKeywords(a, keywords)) byId.set(a.id, a)
  }
  return [...byId.values()]
}

/** 요청 주소 (인증키 포함 — 서버에서만 만들고, 로그·응답에 남기지 않는다) */
export function buildBizinfoUrl(apiKey: string): string {
  const params = new URLSearchParams({ crtfcKey: apiKey, dataType: 'json', searchCnt: String(BIZINFO_SEARCH_COUNT) })
  return `${BIZINFO_API_URL}?${params}`
}

/**
 * 기업마당 API를 호출해 폐업 관련 공고를 가져온다. 실패하면 빈 목록과 이유를 돌려준다 (예외를 던지지 않는다).
 * @param fetchImpl 서버 라우트에서는 Next.js fetch(하루 캐시 옵션 포함)를 넘긴다. 테스트에서는 가짜를 넘긴다
 */
export async function fetchAnnouncements(
  apiKey: string | undefined,
  fetchImpl: (url: string) => Promise<Response>,
): Promise<AnnouncementsResult> {
  if (!apiKey?.trim()) return { ok: false, reason: 'missing-key', items: [] }
  let response: Response
  try {
    response = await fetchImpl(buildBizinfoUrl(apiKey.trim()))
  } catch {
    return { ok: false, reason: 'network-error', items: [] }
  }
  if (!response.ok) return { ok: false, reason: 'http-error', items: [] }
  let json: unknown
  try {
    json = await response.json()
  } catch {
    return { ok: false, reason: 'invalid-response', items: [] }
  }
  const items = normalizeAnnouncements(json)
  return items ? { ok: true, items } : { ok: false, reason: 'invalid-response', items: [] }
}

/* ───────── 화면용 ───────── */

/** 접수가 끝나지 않은 공고만 (마감일을 모르면 남긴다), 마감이 가까운 순 → 마감일 모름은 뒤 */
export function openAnnouncements(items: readonly Announcement[], today: string): Announcement[] {
  return items
    .filter((a) => !a.recruitEnd || a.recruitEnd >= today)
    .sort((a, b) => (a.recruitEnd ?? '9999-12-31').localeCompare(b.recruitEnd ?? '9999-12-31'))
}

/** 마감 임박: 마감일이 오늘부터 7일 이내 */
export const CLOSING_SOON_DAYS = 7

export function isClosingSoon(a: Announcement, today: string): boolean {
  if (!a.recruitEnd || a.recruitEnd < today) return false
  const days = (Date.parse(`${a.recruitEnd}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000
  return days <= CLOSING_SOON_DAYS
}
