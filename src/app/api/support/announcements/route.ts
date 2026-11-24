import {
  ANNOUNCEMENT_REVALIDATE_SECONDS,
  fetchAnnouncements,
  type AnnouncementsResult,
} from '@/lib/support/logic/announcements'

/**
 * GET /api/support/announcements — 기업마당 지원사업정보 API에서 폐업 관련 최신 공고를 가져온다.
 * - 인증키는 서버 환경변수 BIZINFO_API_KEY에서만 읽는다 (NEXT_PUBLIC_ 금지, 응답·로그에 넣지 않음)
 * - 기업마당 응답은 하루 단위로 캐시한다 (fetch next.revalidate). 라우트 자체는 요청마다 실행되므로
 *   키가 없거나 실패한 결과는 캐시되지 않는다
 * - 실패해도 200으로 { ok: false, reason, items: [] }를 돌려준다 (화면은 '불러오지 못했어요'만 표시)
 */
export async function GET(): Promise<Response> {
  const result: AnnouncementsResult = await fetchAnnouncements(process.env.BIZINFO_API_KEY, (url) =>
    fetch(url, { next: { revalidate: ANNOUNCEMENT_REVALIDATE_SECONDS } }),
  )
  return Response.json(result)
}
