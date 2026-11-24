import type { DisposalSession, StoredAnalysisStatus, StoredPhoto } from '@/lib/disposal'
import type { AnalysisStatus } from '../hooks/useAnalysis'
import type { Photo } from '../hooks/usePhotos'

// 화면 상태 ↔ 저장 형식 변환

export function toStoredPhoto(photo: Photo): StoredPhoto {
  const { id, fileName, originalBytes, width, height, bytes, mediaType, dataUrl } = photo
  // base64는 dataUrl에서 다시 만들 수 있어 저장하지 않는다(용량 절반)
  return { id, fileName, originalBytes, width, height, bytes, mediaType, dataUrl: dataUrl || null }
}

/** 저장 공간이 모자라 사진을 빼고 저장했으면 dataUrl·base64가 빈 문자열인 사진이 된다 */
export function fromStoredPhoto(photo: StoredPhoto): Photo {
  const dataUrl = photo.dataUrl ?? ''
  return { ...photo, dataUrl, base64: dataUrl ? dataUrl.slice(dataUrl.indexOf(',') + 1) : '' }
}

const INTERRUPTED = '새로고침으로 분석이 중간에 끊겼어요. 이 사진을 다시 분석해 주세요.'

export function toStoredStatuses(statuses: Record<string, AnalysisStatus>): Record<string, StoredAnalysisStatus> {
  return Object.fromEntries(
    Object.entries(statuses).map(([id, s]) => [id, s.status === 'loading' ? { status: 'error', error: INTERRUPTED } : s]),
  )
}

export function hasSomethingToSave(session: Pick<DisposalSession, 'photos' | 'items' | 'analysis'>): boolean {
  return session.photos.length > 0 || session.items.length > 0 || Object.keys(session.analysis).length > 0
}
