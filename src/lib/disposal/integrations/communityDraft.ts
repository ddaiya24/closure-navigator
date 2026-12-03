import { COMMUNITY_DRAFT_KEY, LISTING_BODY_MAX, LISTING_TITLE_MAX } from '../config'
import type { SaleDraft } from '../types'

// 커뮤니티 판매 게시판으로 넘길 판매글 초안 저장.
// 커뮤니티 모듈이 이 브랜치에 없어 같은 키·형식으로 저장한다. 통합 때 커뮤니티 모듈의 saveSaleDraft로 바꾼다.

type StorageLike = Pick<Storage, 'setItem'>

/** 제목 100자·본문 10,000자로 자르고, images는 HTTPS URL만 최대 6개. draftId(품목 ID)가 있으면 함께 넘긴다 */
export function buildSaleDraft(title: string, body: string, images: string[] = [], draftId?: string): SaleDraft {
  return {
    version: 1,
    title: Array.from(title.trim()).slice(0, LISTING_TITLE_MAX).join(''),
    body: Array.from(body.trim()).slice(0, LISTING_BODY_MAX).join(''),
    images: images.filter((url) => /^https:\/\//.test(url)).slice(0, 6),
    ...(draftId ? { draftId: draftId.slice(0, 200) } : {}),
  }
}

/** 저장에 성공하면 true. 브라우저에서만 호출한다. */
export function saveSaleDraft(draft: SaleDraft, storage: StorageLike | null = typeof window !== 'undefined' ? window.localStorage : null): boolean {
  if (!storage) return false
  try {
    storage.setItem(COMMUNITY_DRAFT_KEY, JSON.stringify(draft))
    return true
  } catch {
    return false
  }
}
