import { describe, expect, it } from 'vitest'
import {
  CommunityValidationError,
  normalizeListOptions,
  toIlikePattern,
  validateCreateComment,
  validateCreatePost,
  validateTradeStatus,
  validateUpdatePost,
} from '../db/validation'

const AUTHOR = '11111111-1111-4111-8111-111111111111'
const POST = '22222222-2222-4222-8222-222222222222'

function issuesOf(run: () => unknown) {
  try {
    run()
  } catch (error) {
    expect(error).toBeInstanceOf(CommunityValidationError)
    return (error as CommunityValidationError).issues
  }
  throw new Error('검증 오류가 나지 않았습니다')
}

function fields(run: () => unknown) {
  return issuesOf(run).map((issue) => issue.field)
}

describe('validateCreatePost', () => {
  const base = { authorId: AUTHOR, category: 'sale', title: '  업소용 냉장고  ', body: ' 상태 좋아요 ' }

  it('앞뒤 공백을 지우고 기본값(출처 manual, 사진·초안 없음)을 채운다', () => {
    expect(validateCreatePost(base)).toEqual({
      authorId: AUTHOR, category: 'sale', title: '업소용 냉장고', body: '상태 좋아요',
      imageUrl: null, source: 'manual', disposalDraftId: null,
    })
  })

  it('제목 100자·본문 5,000자까지 허용하고 넘으면 항목과 이유를 알려 준다', () => {
    expect(() => validateCreatePost({ ...base, title: '가'.repeat(100), body: '나'.repeat(5000) })).not.toThrow()
    const issues = issuesOf(() => validateCreatePost({ ...base, title: '가'.repeat(101), body: '나'.repeat(5001) }))
    expect(issues).toEqual([
      { field: 'title', message: '제목은 100자 이하로 입력해주세요. (지금 101자)' },
      { field: 'body', message: '본문은 5,000자 이하로 입력해주세요. (지금 5,001자)' },
    ])
  })

  it('이모지는 DB(char_length)처럼 1글자로 센다', () => {
    expect(() => validateCreatePost({ ...base, title: '😀'.repeat(100) })).not.toThrow()
  })

  it('빈 제목·공백뿐인 본문은 오류', () => {
    expect(fields(() => validateCreatePost({ ...base, title: '', body: '   ' }))).toEqual(['title', 'body'])
  })

  it('허용되지 않은 게시판 값(화면 값 qa 포함)은 오류', () => {
    expect(fields(() => validateCreatePost({ ...base, category: 'qa' }))).toEqual(['category'])
    expect(fields(() => validateCreatePost({ ...base, category: 'notice' }))).toEqual(['category'])
    expect(validateCreatePost({ ...base, category: 'qna' }).category).toBe('qna')
  })

  it('작성자 ID는 uuid여야 한다', () => {
    expect(fields(() => validateCreatePost({ ...base, authorId: 'demo-a' }))).toEqual(['authorId'])
  })

  it('사진 주소는 HTTPS만, 계정 정보가 든 주소는 거절', () => {
    expect(validateCreatePost({ ...base, imageUrl: 'https://example.com/a.jpg' }).imageUrl).toBe('https://example.com/a.jpg')
    expect(validateCreatePost({ ...base, imageUrl: '' }).imageUrl).toBeNull()
    expect(fields(() => validateCreatePost({ ...base, imageUrl: 'http://example.com/a.jpg' }))).toEqual(['imageUrl'])
    expect(fields(() => validateCreatePost({ ...base, imageUrl: 'https://u:p@example.com/a.jpg' }))).toEqual(['imageUrl'])
  })

  it("물품 정리 초안 ID는 출처 'disposal'일 때만", () => {
    expect(validateCreatePost({ ...base, source: 'disposal', disposalDraftId: 'item-1' })).toMatchObject({ source: 'disposal', disposalDraftId: 'item-1' })
    expect(fields(() => validateCreatePost({ ...base, disposalDraftId: 'item-1' }))).toEqual(['disposalDraftId'])
    expect(fields(() => validateCreatePost({ ...base, source: 'photo' }))).toEqual(['source'])
  })

  it('입력이 객체가 아니면 필수 항목을 모두 알려 준다', () => {
    expect(fields(() => validateCreatePost(null))).toEqual(['authorId', 'category', 'title', 'body'])
  })
})

describe('validateUpdatePost', () => {
  it('바꿀 값만 돌려준다', () => {
    expect(validateUpdatePost({ title: ' 새 제목 ' })).toEqual({ title: '새 제목' })
    expect(validateUpdatePost({ imageUrl: null })).toEqual({ imageUrl: null })
  })

  it('게시판은 바꿀 수 없고, 바꿀 값이 없으면 오류', () => {
    expect(fields(() => validateUpdatePost({ category: 'free', title: '제목' }))).toEqual(['category'])
    expect(fields(() => validateUpdatePost({}))).toEqual(['input'])
  })

  it('길이 제한은 새 글과 같다', () => {
    expect(fields(() => validateUpdatePost({ body: '가'.repeat(5001) }))).toEqual(['body'])
  })
})

describe('validateTradeStatus', () => {
  it('open · reserved · done만 허용 (화면 값 closed는 오류)', () => {
    expect(validateTradeStatus('reserved')).toBe('reserved')
    expect(fields(() => validateTradeStatus('closed'))).toEqual(['status'])
  })
})

describe('validateCreateComment', () => {
  it('댓글은 1~1,000자', () => {
    expect(validateCreateComment({ postId: POST, authorId: AUTHOR, body: ' 좋아요 ' }).body).toBe('좋아요')
    expect(() => validateCreateComment({ postId: POST, authorId: AUTHOR, body: '가'.repeat(1000) })).not.toThrow()
    expect(issuesOf(() => validateCreateComment({ postId: POST, authorId: AUTHOR, body: '가'.repeat(1001) }))).toEqual([
      { field: 'body', message: '댓글은 1,000자 이하로 입력해주세요. (지금 1,001자)' },
    ])
    expect(fields(() => validateCreateComment({ postId: 'x', authorId: AUTHOR, body: '' }))).toEqual(['postId', 'body'])
  })
})

describe('normalizeListOptions', () => {
  it('기본 20개, 최대 50개, 빈 검색어는 없음', () => {
    expect(normalizeListOptions()).toEqual({ category: null, search: null, limit: 20, cursor: null })
    expect(normalizeListOptions({ limit: 500, search: '   ' })).toMatchObject({ limit: 50, search: null })
  })

  it('잘못된 게시판·개수는 오류', () => {
    expect(fields(() => normalizeListOptions({ category: 'qa' as never, limit: 0 }))).toEqual(['category', 'limit'])
  })
})

describe('toIlikePattern', () => {
  it('사용자가 입력한 % _ \\ 는 글자 그대로 찾도록 이스케이프한다', () => {
    expect(toIlikePattern('냉장고')).toBe('%냉장고%')
    expect(toIlikePattern('50%_할인')).toBe('%50\\%\\_할인%')
    expect(toIlikePattern('a\\b')).toBe('%a\\\\b%')
  })
})
