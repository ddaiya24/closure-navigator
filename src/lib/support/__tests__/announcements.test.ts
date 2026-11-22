import { describe, expect, it, vi } from 'vitest'
import {
  BIZINFO_API_URL,
  buildBizinfoUrl,
  extractItems,
  fetchAnnouncements,
  isClosingSoon,
  matchesKeywords,
  normalizeAnnouncements,
  normalizeItem,
  openAnnouncements,
  parseRecruitPeriod,
  stripHtml,
  type Announcement,
} from '../logic/announcements'

/** 기업마당 지원사업정보 API 문서의 응답 예시(JSON) 항목 — 키워드에 맞게 사업 개요만 바꿈 */
const docItem = {
  title: '착한임대인 장관 표창 신청 연장 공고',
  link: 'https://www.bizinfo.go.kr/web/lay1/bbs/S1T122C128/AS/74/view.do?pblancId=PBLN_000000000080236',
  seq: 'PBLN_000000000080236',
  author: '중소벤처기업부',
  excInsttNm: '지방중소벤처기업청',
  description: '코로나19라는 힘든 상황속에서소상공인에게 자발적으로 임대료를인하한 임대인을 선정하는 사업입니다.',
  reqstDt: '20220727 ~ 20220930',
  hashTags: '2022,금융,충북,대전,중소벤처기업부',
  pblancNm: '착한임대인 장관 표창 신청 연장 공고',
  pblancUrl: 'https://www.bizinfo.go.kr/web/lay1/bbs/S1T122C128/AS/74/view.do?pblancId=PBLN_000000000080236',
  pblancId: 'PBLN_000000000080236',
  jrsdInsttNm: '중소벤처기업부',
  bsnsSumryCn: '<p>코로나19라는 힘든 상황속에서 <b>소상공인</b>에게&nbsp;임대료를 인하한 임대인을 선정하는 사업입니다.</p>',
  reqstBeginEndDe: '20220727 ~ 20220930',
}

const closureItem = {
  pblancId: 'PBLN_2',
  pblancNm: '2026년 희망리턴패키지 폐업 지원 공고',
  jrsdInsttNm: '중소벤처기업부',
  bsnsSumryCn: '폐업 예정 소상공인 지원',
  reqstBeginEndDe: '예산 소진시까지',
  pblancUrl: 'https://www.bizinfo.go.kr/x',
  hashTags: '2026,경영,서울',
}

const unrelated = { pblancId: 'PBLN_3', pblancNm: '수출 바우처 모집', bsnsSumryCn: '수출 기업 지원', reqstBeginEndDe: '20260101 ~ 20261231' }

const docShape = (items: unknown[]) => ({ jsonArray: { title: '기업마당 지원사업정보', item: items } })

describe('응답 정리', () => {
  it('문서 예시 항목 → 화면 형식 (HTML 태그 제거, 지역 해시태그, 신청 기간)', () => {
    expect(normalizeItem(docItem)).toEqual({
      id: 'PBLN_000000000080236',
      title: '착한임대인 장관 표창 신청 연장 공고',
      agency: '중소벤처기업부',
      region: '충북,대전',
      recruitStart: '2022-07-27',
      recruitEnd: '2022-09-30',
      url: docItem.pblancUrl,
      bodyText: '코로나19라는 힘든 상황속에서 소상공인 에게 임대료를 인하한 임대인을 선정하는 사업입니다.',
    })
  })

  it('신청 기간이 날짜 형식이 아니면 null', () => {
    // 실제 응답(2026-11-23 확인)은 하이픈 형식
    expect(parseRecruitPeriod('2026-11-18 ~ 2026-11-25')).toEqual({ start: '2026-11-18', end: '2026-11-25' })
    expect(parseRecruitPeriod('예산 소진시까지')).toEqual({ start: null, end: null })
    expect(parseRecruitPeriod('20260230 ~ 20260310')).toEqual({ start: null, end: '2026-03-10' }) // 없는 날짜
    expect(normalizeItem(closureItem)).toMatchObject({ recruitStart: null, recruitEnd: null, region: '서울' })
  })

  it('ID나 제목이 없으면 버린다', () => {
    expect(normalizeItem({ pblancNm: '제목만' })).toBeNull()
    expect(normalizeItem({ pblancId: 'x' })).toBeNull()
  })

  it('응답 모양: 문서 예시(jsonArray.item)와 jsonArray 배열 둘 다 받고, 다르면 null', () => {
    expect(extractItems(docShape([docItem]))).toHaveLength(1)
    expect(extractItems({ jsonArray: [docItem, null] })).toHaveLength(1)
    expect(extractItems({ error: '인증키 오류' })).toBeNull()
    expect(extractItems('문자열')).toBeNull()
  })

  it('제목에 폐업 관련 키워드가 있는 공고만, id 중복 제거', () => {
    // docItem은 사업 개요에만 '소상공인'이 있는 일반 사업 → 빠진다
    const result = normalizeAnnouncements(docShape([docItem, closureItem, unrelated, { ...closureItem, pblancNm: '중복' }]))
    expect(result?.map((a) => a.id)).toEqual(['PBLN_2'])
    expect(result?.[0].title).toBe('2026년 희망리턴패키지 폐업 지원 공고') // 먼저 나온 것 우선
  })

  it('stripHtml', () => {
    expect(stripHtml('<p>가&amp;나<br/>다</p>')).toBe('가&나\n다')
  })
})

describe('fetchAnnouncements', () => {
  const ok = (json: unknown) => Promise.resolve(new Response(JSON.stringify(json), { status: 200 }))

  it('키가 없으면 호출하지 않고 { ok: false, reason: missing-key }', async () => {
    const fetchImpl = vi.fn()
    expect(await fetchAnnouncements(undefined, fetchImpl)).toEqual({ ok: false, reason: 'missing-key', items: [] })
    expect(await fetchAnnouncements('  ', fetchImpl)).toEqual({ ok: false, reason: 'missing-key', items: [] })
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('문서의 주소와 파라미터(crtfcKey, dataType=json, searchCnt)로 호출한다', async () => {
    const fetchImpl = vi.fn((_url: string) => ok(docShape([closureItem])))
    const result = await fetchAnnouncements('TEST-KEY', fetchImpl)
    const url = new URL(fetchImpl.mock.calls[0][0])
    expect(`${url.origin}${url.pathname}`).toBe(BIZINFO_API_URL)
    expect(Object.fromEntries(url.searchParams)).toEqual({ crtfcKey: 'TEST-KEY', dataType: 'json', searchCnt: '500' })
    expect(result).toMatchObject({ ok: true, items: [{ id: 'PBLN_2' }] })
  })

  it('실패 이유: 네트워크 / HTTP 오류 / 응답 모양이 다름 — 키는 결과에 들어가지 않는다', async () => {
    const results = [
      await fetchAnnouncements('KEY-SECRET', () => Promise.reject(new Error('offline'))),
      await fetchAnnouncements('KEY-SECRET', () => Promise.resolve(new Response('', { status: 500 }))),
      await fetchAnnouncements('KEY-SECRET', () => Promise.resolve(new Response('<html>', { status: 200 }))),
      await fetchAnnouncements('KEY-SECRET', () => ok({ result: 'INVALID KEY' })),
    ]
    expect(results.map((r) => !r.ok && r.reason)).toEqual(['network-error', 'http-error', 'invalid-response', 'invalid-response'])
    expect(JSON.stringify(results)).not.toContain('KEY-SECRET')
  })

  it('요청 주소는 키를 쿼리로 넣는다 (서버에서만 만든다)', () => {
    expect(buildBizinfoUrl('a b')).toBe(`${BIZINFO_API_URL}?crtfcKey=a+b&dataType=json&searchCnt=500`)
  })
})

describe('화면용', () => {
  const a = (id: string, recruitEnd: string | null): Announcement => ({
    id,
    title: id,
    agency: '-',
    region: null,
    recruitStart: null,
    recruitEnd,
    url: '',
    bodyText: '',
  })

  it('접수가 끝난 공고는 빼고 마감이 가까운 순, 마감일 모름은 뒤', () => {
    const items = [a('later', '2026-12-31'), a('ended', '2026-11-17'), a('unknown', null), a('today', '2026-11-18')]
    expect(openAnnouncements(items, '2026-11-18').map((x) => x.id)).toEqual(['today', 'later', 'unknown'])
  })

  it('마감 임박: 오늘부터 7일 이내 (경계 포함)', () => {
    expect(isClosingSoon(a('x', '2026-11-25'), '2026-11-18')).toBe(true)
    expect(isClosingSoon(a('x', '2026-11-26'), '2026-11-18')).toBe(false)
    expect(isClosingSoon(a('x', '2026-11-17'), '2026-11-18')).toBe(false)
    expect(isClosingSoon(a('x', null), '2026-11-18')).toBe(false)
  })

  it('키워드 판단은 제목만 본다 (띄어 쓸 수 있는 말은 붙여 써도)', () => {
    expect(matchesKeywords({ ...a('x', null), title: '재창업 지원' })).toBe(true)
    expect(matchesKeywords({ ...a('x', null), title: '2026년 점포 철거 지원' })).toBe(true)
    expect(matchesKeywords({ ...a('x', null), title: '희망리턴패키지 모집' })).toBe(true)
    expect(matchesKeywords(a('수출', null))).toBe(false)
  })

  it("2026-11-23 실제 응답에 많던 일반 사업은 빠진다 ('소상공인', 사업 개요의 '폐업자 제외')", () => {
    expect(matchesKeywords({ ...a('x', null), title: '[강원] 동해시 2026년 소상공인 카드수수료 지원사업 추가 접수 공고' })).toBe(false)
    expect(
      matchesKeywords({ ...a('x', null), title: '[부산] 소상공인 에너지바우처 지급 시행 수정 공고', bodyText: '폐업자는 지원 제외' }),
    ).toBe(false)
    // 띄어쓰기를 지우면 생기는 엉뚱한 '재기' (실제 응답에 있던 제목)
    expect(matchesKeywords({ ...a('x', null), title: '2026년 서천 해양 블루바이오 신소재 기반 예비창업자 지원 프로그램' })).toBe(false)
    expect(matchesKeywords({ ...a('x', null), title: '소재기업 육성' })).toBe(false)
    expect(matchesKeywords({ ...a('x', null), title: '소상공인 재기 지원' })).toBe(true)
    expect(matchesKeywords({ ...a('x', null), title: '[재기지원] 모집' })).toBe(true)
  })
})
