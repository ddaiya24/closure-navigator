import { getStorageWarning, previewCommunity, subscribe } from '../local'
import type { CommunityStore } from './types'

/**
 * 로컬 체험 모드 저장소 — 기존 localStorage 저장 코드(../local.ts)를 공통 인터페이스로 감싼 것.
 * 동작은 DB 연결 전과 같다 (출처 정보 origin은 저장하지 않는다).
 */
export const localStore: CommunityStore = {
  mode: 'local',
  limits: { bodyMax: 10000, commentMax: 2000, imagesMax: 6 },
  listPosts: (category, query) => previewCommunity.list(category, query),
  getPost: (id) => previewCommunity.detail(id),
  createPost: (actor, input) => previewCommunity.create(actor, input),
  updatePost: (actor, id, input) => previewCommunity.update(actor, id, input),
  deletePost: (actor, id) => previewCommunity.remove(actor, id),
  closePost: (actor, id) => previewCommunity.close(actor, id),
  createComment: (actor, postId, body) => previewCommunity.comment(actor, postId, body),
  subscribe,
  storageWarning: getStorageWarning,
}
