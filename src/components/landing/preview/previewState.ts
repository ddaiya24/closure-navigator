import type { PreviewContent } from './previewContent'
import type { PreviewScene } from './previewScript'

/** 휴대폰 미리보기의 현재 상태. 장면을 차례로 적용해 만든다 (순수 함수, React 없음) */
export interface PreviewState {
  checked: readonly string[]
  stamped: readonly string[]
  progress: number
  stage: number
  /** 폰 화면 안 스크롤 (px) */
  scroll: number
  sheetOpen: boolean
}

/**
 * 사이클 처음 상태. 'stamp' 장면이 있는 할 일만 도장 없이 시작하고, 나머지 할 일은 처음부터 도장이 보인다.
 */
export function initialPreviewState(
  content: Pick<PreviewContent, 'initialStage' | 'initialProgress' | 'tasks'>,
  script: readonly PreviewScene[],
): PreviewState {
  const stampedLater = new Set(script.flatMap((s) => (s.action === 'stamp' ? [s.taskId] : [])))
  return {
    checked: [],
    stamped: content.tasks.map((t) => t.id).filter((id) => !stampedLater.has(id)),
    progress: content.initialProgress,
    stage: content.initialStage,
    scroll: 0,
    sheetOpen: false,
  }
}

export function applyScene(state: PreviewState, scene: PreviewScene): PreviewState {
  switch (scene.action) {
    case 'check':
      return state.checked.includes(scene.taskId) ? state : { ...state, checked: [...state.checked, scene.taskId] }
    case 'stamp':
      return state.stamped.includes(scene.taskId) ? state : { ...state, stamped: [...state.stamped, scene.taskId] }
    case 'progress':
      return { ...state, progress: clamp01(scene.value), stage: scene.stage ?? state.stage }
    case 'scroll':
      return { ...state, scroll: Math.max(0, scene.value) }
    case 'openSheet':
      return { ...state, sheetOpen: true }
    case 'closeSheet':
      return { ...state, sheetOpen: false }
    case 'hold':
      return state
  }
}

/** 장면 0번부터 lastIndex번까지 적용한 상태 */
export function stateAtScene(initial: PreviewState, script: readonly PreviewScene[], lastIndex: number): PreviewState {
  return script.slice(0, Math.max(0, lastIndex + 1)).reduce(applyScene, initial)
}

function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v
}
