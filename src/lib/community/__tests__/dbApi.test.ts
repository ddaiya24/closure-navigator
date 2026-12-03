import { describe, expect, it } from 'vitest'
import { parseCommentBody, parseCreateBody, parseListQuery, parseStatusBody, parseUpdateBody, toApiPost } from '../db/api'
import { rowToDbPost } from '../db/mappers'
import { CommunityValidationError } from '../db/validation'

const AUTHOR = '11111111-1111-4111-8111-111111111111'

function issueFields(run: () => unknown) {
  try {
    run()
  } catch (error) {
    expect(error).toBeInstanceOf(CommunityValidationError)
    return (error as CommunityValidationError).issues.map((issue) => issue.field)
  }
  throw new Error('검증 오류가 나지 않았습니다')
}

describe('parseListQuery', () => {
  it('화면 게시판 값 qa → qna, all·빈 값은 전체', () => {
    expect(parseListQuery(new URLSearchParams('category=qa&q=냉장고&cursor=abc&limit=10'))).toEqual({ category: 'qna', search: '냉장고', cursor: 'abc', limit: 10 })
    expect(parseListQuery(new URLSearchParams('category=all'))).toEqual({ category: undefined, search: undefined, cursor: null, limit: undefined })
    expect(parseListQuery(new URLSearchParams(''))).toMatchObject({ category: undefined, limit: undefined })
  })

  it('숫자가 아닌 limit은 NaN으로 넘겨 검증에서 걸리게 한다', () => {
    expect(parseListQuery(new URLSearchParams('limit=abc')).limit).toBeNaN()
  })
})

describe('parseCreateBody', () => {
  it('작성자는 서버 값으로, 본문의 authorId는 무시한다', () => {
    expect(parseCreateBody({ authorId: 'someone-else', category: 'qa', title: 't', body: 'b' }, AUTHOR)).toEqual({ authorId: AUTHOR, category: 'qna', title: 't', body: 'b' })
  })

  it('화면 images 배열은 첫 장만 imageUrl로, 빈 배열은 사진 없음', () => {
    expect(parseCreateBody({ category: 'sale', title: 't', body: 'b', images: ['https://a.com/1.jpg', 'https://a.com/2.jpg'] }, AUTHOR)).toMatchObject({ imageUrl: 'https://a.com/1.jpg' })
    expect(parseCreateBody({ category: 'sale', title: 't', body: 'b', images: [] }, AUTHOR)).toMatchObject({ imageUrl: null })
  })

  it('출처·초안 ID는 그대로 넘긴다 (검증은 저장 함수)', () => {
    expect(parseCreateBody({ category: 'sale', title: 't', body: 'b', source: 'disposal', disposalDraftId: 'item-1' }, AUTHOR)).toMatchObject({ source: 'disposal', disposalDraftId: 'item-1' })
  })

  it('객체가 아니거나 images 형식이 틀리면 400 검증 오류', () => {
    expect(issueFields(() => parseCreateBody([], AUTHOR))).toEqual(['body'])
    expect(issueFields(() => parseCreateBody({ images: 'https://a.com/1.jpg' }, AUTHOR))).toEqual(['images'])
    expect(issueFields(() => parseCreateBody({ images: [1] }, AUTHOR))).toEqual(['images'])
  })
})

describe('parseUpdateBody', () => {
  it('게시판은 변경 값에서 빼고 따로 돌려준다', () => {
    expect(parseUpdateBody({ category: 'qa', title: '새 제목', body: '본문', images: [] })).toEqual({ changes: { title: '새 제목', body: '본문', imageUrl: null }, category: 'qna' })
    expect(parseUpdateBody({ title: '새 제목' })).toEqual({ changes: { title: '새 제목' }, category: undefined })
  })
})

describe('parseStatusBody', () => {
  it('open · reserved · done, 화면 값 closed는 done', () => {
    expect(parseStatusBody({ status: 'reserved' })).toBe('reserved')
    expect(parseStatusBody({ status: 'closed' })).toBe('done')
    expect(issueFields(() => parseStatusBody({ status: 'sold' }))).toEqual(['status'])
    expect(issueFields(() => parseStatusBody(null))).toEqual(['body'])
  })
})

describe('parseCommentBody', () => {
  it('body 값만 꺼낸다', () => {
    expect(parseCommentBody({ body: '좋아요', authorId: 'x' })).toBe('좋아요')
  })
})

describe('toApiPost', () => {
  it('화면 Post 형식 + 원래 거래 상태·조회수·댓글 수·출처', () => {
    const post = rowToDbPost({
      id: 'p1', author_id: AUTHOR, author_nickname: 'A', category: 'sale', title: 't', body: 'b', image_url: null,
      trade_status: 'reserved', source: 'disposal', disposal_draft_id: 'item-1', view_count: 4, comment_count: 1,
      created_at: '2026-12-03T00:00:00Z', updated_at: '2026-12-03T00:00:00Z',
    })
    expect(toApiPost(post)).toEqual({
      id: 'p1', category: 'sale', title: 't', body: 'b', images: [], author: { id: AUTHOR, name: 'A' }, status: 'open',
      createdAt: '2026-12-03T00:00:00.000Z', updatedAt: '2026-12-03T00:00:00.000Z',
      tradeStatus: 'reserved', viewCount: 4, commentCount: 1, source: 'disposal',
    })
  })
})
