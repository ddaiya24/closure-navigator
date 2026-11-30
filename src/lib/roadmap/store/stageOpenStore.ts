import type { StageId } from '../data/types'
import type { StageOpenOverrides } from '../logic/stageView'

/**
 * 사용자가 펼치거나 접은 단계 기록 (브라우저 localStorage, 2026-11-30).
 * 진행 상태(roadmap-progress)와 다른 키라 대시보드·캘린더가 읽는 데이터에는 영향이 없다.
 * 함수를 부를 때만 저장소를 찾으므로 서버 렌더링 중에도 오류가 나지 않는다.
 */
export const ROADMAP_STAGE_OPEN_STORAGE_KEY = 'closure-navigator:roadmap-stage-open:v1'

function getStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

/** 저장된 기록. 없거나 손상됐으면 빈 기록 (모두 기본 규칙) */
export function getStageOpen(): StageOpenOverrides {
  try {
    const raw = getStorage()?.getItem(ROADMAP_STAGE_OPEN_STORAGE_KEY)
    if (!raw) return {}
    const data: unknown = JSON.parse(raw)
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {}
    return Object.fromEntries(
      Object.entries(data).filter((entry): entry is [StageId, boolean] => typeof entry[1] === 'boolean'),
    )
  } catch {
    return {}
  }
}

/** 기록을 저장한다. 저장할 수 없으면(사생활 보호 모드 등) 이번 방문 동안만 기억한다 */
export function saveStageOpen(overrides: StageOpenOverrides): void {
  try {
    getStorage()?.setItem(ROADMAP_STAGE_OPEN_STORAGE_KEY, JSON.stringify(overrides))
  } catch {
    // 저장하지 못해도 화면 동작에는 문제없다
  }
}
