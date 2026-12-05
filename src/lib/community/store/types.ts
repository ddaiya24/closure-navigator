import type { DemoKey } from '../demoUsers'
import type { Comment, Post, PostInput, User } from '../types'

/**
 * 커뮤니티 저장소 공통 인터페이스 (2026-12-03). 화면은 이 함수들만 쓴다.
 * - localStore: 이 브라우저의 localStorage (DB가 설정되지 않았을 때, 로컬 체험 모드)
 * - apiStore: 서버 API(/api/community/*) → Neon DB (DATABASE_URL이 설정됐을 때)
 */

export type StoreMode = 'local' | 'db'

/**
 * 글·댓글을 쓰는 사람. demoKey는 DB 모드에서 서버에 보낼 체험 사용자 값.
 * 로그인한 계정이면 demoKey가 없다 (서버가 쿠키 세션으로 사용자를 정한다, 2026-12-05)
 */
export interface Actor extends User {
  demoKey?: DemoKey
}

/** 물품 정리 기능에서 넘어온 판매글 (DB 모드에서 source·disposal_draft_id로 저장) */
export interface PostOrigin {
  source: 'disposal'
  disposalDraftId: string | null
}

export interface PostDetailData {
  post: Post
  comments: Comment[]
}

export interface StoreLimits {
  bodyMax: number
  commentMax: number
  imagesMax: number
}

export interface CommunityStore {
  mode: StoreMode
  /** 입력 칸 글자 수·사진 개수 제한 (저장소마다 다르다) */
  limits: StoreLimits
  listPosts(category: string, query: string): Promise<Post[]>
  /** countView: DB 모드에서 조회수를 1 올릴지 (처음 열 때만 true) */
  getPost(id: string, options?: { countView?: boolean }): Promise<PostDetailData>
  createPost(actor: Actor | null, input: PostInput, origin?: PostOrigin): Promise<Post>
  updatePost(actor: Actor | null, id: string, input: PostInput): Promise<Post>
  deletePost(actor: Actor | null, id: string): Promise<void>
  /** 판매·구매 글 거래 마감 */
  closePost(actor: Actor | null, id: string): Promise<Post>
  createComment(actor: Actor | null, postId: string, body: string): Promise<Comment>
  /** 데이터가 바뀌었을 때(다른 탭·창 포함) 알림. 해제 함수를 돌려준다 */
  subscribe(onChange: () => void): () => void
  /** 로컬 저장소의 손상된 항목 안내 (DB 모드는 빈 문자열) */
  storageWarning(): string
}

/** GET /api/community/session 응답 */
export type CommunitySession = { mode: 'local' } | { mode: 'db'; user: User | null; /** 로그인한 계정이면 true */ account?: boolean }
