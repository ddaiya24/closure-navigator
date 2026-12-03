/**
 * Neon DB의 커뮤니티 테이블 형식 (2026-12-03). 화면 타입(../types.ts)과 값·이름이 다르다 — 변환은 mappers.ts.
 * 서버·테스트 어디서나 쓸 수 있는 순수 정의만 둔다 (DB 연결 코드는 ../server/repository.ts).
 * 길이 제한은 DB의 CHECK 제약과 같다 (char_length = 글자 수, 이모지도 1글자).
 */

export const DB_CATEGORIES = ['sale', 'buy', 'qna', 'free'] as const
export type DbCategory = (typeof DB_CATEGORIES)[number]

/** 거래 상태는 판매·구매 글에만 있다 (Q&A·자유는 null — DB 제약 posts_trade_status_only_for_trade) */
export const TRADE_CATEGORIES = ['sale', 'buy'] as const satisfies readonly DbCategory[]
export const TRADE_STATUSES = ['open', 'reserved', 'done'] as const
export type TradeStatus = (typeof TRADE_STATUSES)[number]

export const POST_SOURCES = ['manual', 'disposal'] as const
export type PostSource = (typeof POST_SOURCES)[number]

export const LIMITS = {
  titleMax: 100,
  bodyMax: 5000,
  commentMax: 1000,
  imageUrlMax: 2048,
  disposalDraftIdMax: 200,
  pageSize: 20,
  pageSizeMax: 50,
  searchMax: 100,
  /** 같은 작성자는 이 시간(초) 안에 글 1개 */
  postIntervalSeconds: 10,
} as const

/** 글 (작성자 닉네임 포함, 목록에서는 댓글 개수도) */
export interface DbPost {
  id: string
  authorId: string
  authorNickname: string
  category: DbCategory
  title: string
  body: string
  imageUrl: string | null
  tradeStatus: TradeStatus | null
  source: PostSource
  disposalDraftId: string | null
  viewCount: number
  /** 삭제되지 않은 댓글 수 */
  commentCount: number
  createdAt: string
  updatedAt: string
}

export interface DbComment {
  id: string
  postId: string
  authorId: string
  authorNickname: string
  body: string
  createdAt: string
  updatedAt: string
}

export interface PostPage {
  posts: DbPost[]
  /** 다음 페이지를 가져올 때 넘기는 값. 마지막 페이지면 null */
  nextCursor: string | null
}

export interface CreatePostInput {
  authorId: string
  category: DbCategory
  title: string
  body: string
  imageUrl?: string | null
  source?: PostSource
  disposalDraftId?: string | null
}

/** 글 수정에서 바꿀 수 있는 값 (게시판은 바꿀 수 없다) */
export interface UpdatePostInput {
  title?: string
  body?: string
  imageUrl?: string | null
}

export interface CreateCommentInput {
  postId: string
  authorId: string
  body: string
}

export interface ListPostsOptions {
  category?: DbCategory
  search?: string
  limit?: number
  cursor?: string | null
}
