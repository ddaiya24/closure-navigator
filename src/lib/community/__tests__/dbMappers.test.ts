import { describe, expect, it } from 'vitest'
import {
  decodeCursor,
  encodeCursor,
  rowToDbComment,
  rowToDbPost,
  toDbCategory,
  toDbCreateInput,
  toDbTradeStatus,
  toDbUpdateInput,
  toUiCategory,
  toUiComment,
  toUiPost,
  toUiStatus,
} from '../db/mappers'

const ID = '33333333-3333-4333-8333-333333333333'
const AUTHOR = '11111111-1111-4111-8111-111111111111'

const postRow = {
  id: ID, author_id: AUTHOR, author_nickname: '체험 사용자 A', category: 'qna', title: '폐업 신고 순서', body: '본문',
  image_url: null, trade_status: null, source: 'manual', disposal_draft_id: null, view_count: '3', comment_count: 2,
  created_at: new Date('2026-12-03T01:02:03.456Z'), updated_at: '2026-12-03 01:05:00+00',
}

describe('게시판·거래 상태 변환', () => {
  it('화면 qa ↔ DB qna, 나머지는 같다', () => {
    expect(toDbCategory('qa')).toBe('qna')
    expect(toUiCategory('qna')).toBe('qa')
    for (const value of ['sale', 'buy', 'free'] as const) {
      expect(toDbCategory(value)).toBe(value)
      expect(toUiCategory(value)).toBe(value)
    }
  })

  it('DB done → 화면 closed, open·reserved → 화면 open, null은 그대로', () => {
    expect(toUiStatus('done')).toBe('closed')
    expect(toUiStatus('open')).toBe('open')
    expect(toUiStatus('reserved')).toBe('open')
    expect(toUiStatus(null)).toBeNull()
    expect(toDbTradeStatus('closed')).toBe('done')
    expect(toDbTradeStatus('open')).toBe('open')
  })
})

describe('DB 행 → DB 객체', () => {
  it('snake_case를 camelCase로, 날짜는 ISO 문자열, 숫자 문자열은 숫자로', () => {
    expect(rowToDbPost(postRow)).toEqual({
      id: ID, authorId: AUTHOR, authorNickname: '체험 사용자 A', category: 'qna', title: '폐업 신고 순서', body: '본문',
      imageUrl: null, tradeStatus: null, source: 'manual', disposalDraftId: null, viewCount: 3, commentCount: 2,
      createdAt: '2026-12-03T01:02:03.456Z', updatedAt: '2026-12-03T01:05:00.000Z',
    })
  })

  it('목록이 아닌 조회에서 comment_count가 없으면 0', () => {
    const { comment_count: _ignored, ...row } = postRow
    expect(rowToDbPost(row).commentCount).toBe(0)
  })

  it('알 수 없는 게시판·거래 상태 값은 오류', () => {
    expect(() => rowToDbPost({ ...postRow, category: 'qa' })).toThrow('알 수 없는 게시판')
    expect(() => rowToDbPost({ ...postRow, category: 'sale', trade_status: 'closed' })).toThrow('알 수 없는 거래 상태')
  })

  it('댓글 행', () => {
    expect(rowToDbComment({ id: 'c1', post_id: ID, author_id: AUTHOR, author_nickname: 'B', body: '답변', created_at: '2026-12-03T00:00:00Z', updated_at: '2026-12-03T00:00:00Z' }))
      .toMatchObject({ id: 'c1', postId: ID, authorNickname: 'B', createdAt: '2026-12-03T00:00:00.000Z' })
  })
})

describe('DB 객체 → 화면 타입', () => {
  it('작성자는 { id, name }, 사진 주소 하나는 images 배열로, 화면에 없는 값은 뺀다', () => {
    const post = rowToDbPost({ ...postRow, category: 'sale', trade_status: 'done', image_url: 'https://example.com/a.jpg' })
    expect(toUiPost(post)).toEqual({
      id: ID, category: 'sale', title: '폐업 신고 순서', body: '본문', images: ['https://example.com/a.jpg'],
      author: { id: AUTHOR, name: '체험 사용자 A' }, status: 'closed',
      createdAt: '2026-12-03T01:02:03.456Z', updatedAt: '2026-12-03T01:05:00.000Z',
    })
    expect(toUiPost(rowToDbPost(postRow))).toMatchObject({ category: 'qa', status: null, images: [] })
  })

  it('댓글', () => {
    const comment = rowToDbComment({ id: 'c1', post_id: ID, author_id: AUTHOR, author_nickname: 'B', body: '답변', created_at: '2026-12-03T00:00:00Z', updated_at: '2026-12-03T00:00:00Z' })
    expect(toUiComment(comment)).toEqual({ id: 'c1', postId: ID, author: { id: AUTHOR, name: 'B' }, body: '답변', createdAt: '2026-12-03T00:00:00.000Z' })
  })
})

describe('화면 입력 → DB 입력', () => {
  it('게시판 값을 바꾸고, 사진은 첫 장만, 출처 기본값 manual', () => {
    expect(toDbCreateInput({ category: 'qa', title: 't', body: 'b', images: ['https://a.com/1.jpg', 'https://a.com/2.jpg'] }, AUTHOR)).toEqual({
      authorId: AUTHOR, category: 'qna', title: 't', body: 'b', imageUrl: 'https://a.com/1.jpg', source: 'manual', disposalDraftId: null,
    })
    expect(toDbCreateInput({ category: 'sale', title: 't', body: 'b', images: [] }, AUTHOR, { source: 'disposal', disposalDraftId: 'item-1' }))
      .toMatchObject({ imageUrl: null, source: 'disposal', disposalDraftId: 'item-1' })
  })

  it('수정 입력', () => {
    expect(toDbUpdateInput({ title: 't', body: 'b', images: [] })).toEqual({ title: 't', body: 'b', imageUrl: null })
  })
})

describe('목록 커서', () => {
  it('마이크로초까지 그대로 왕복한다', () => {
    const cursor = encodeCursor('2026-12-03T01:02:03.456789Z', ID)
    expect(decodeCursor(cursor)).toEqual({ createdAt: '2026-12-03T01:02:03.456789Z', id: ID })
  })

  it('형식이 틀린 커서는 null', () => {
    expect(decodeCursor(null)).toBeNull()
    expect(decodeCursor('not-base64-json')).toBeNull()
    expect(decodeCursor(encodeCursor('어제', ID))).toBeNull()
    expect(decodeCursor(encodeCursor('2026-12-03T00:00:00Z', 'demo-a'))).toBeNull()
  })
})
