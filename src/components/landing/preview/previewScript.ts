/**
 * 휴대폰 미리보기의 연출 순서 (장면 목록). 장면을 더하거나 빼거나 순서를 바꿀 때는 이 파일만 고친다.
 * at: 한 사이클 시작부터의 시간(ms). 오름차순으로 적는다.
 * 마지막 장면 뒤 LOOP_REST_MS 동안 쉬고 처음 상태로 돌아가 반복한다 (한 사이클 약 10초).
 * action 종류는 README.md 참고.
 */
export type PreviewScene =
  /** 할 일 체크 (체크 원이 차오르고 글자가 흐려진다) */
  | { at: number; action: 'check'; taskId: string }
  /** 할 일의 날짜 도장이 찍히듯 나타난다 (이 장면이 있는 할 일은 처음에 도장이 없다) */
  | { at: number; action: 'stamp'; taskId: string }
  /** 진행률 바를 value(0~1)까지 채우고, stage가 있으면 'N단계 중 M단계'의 M을 바꾼다 */
  | { at: number; action: 'progress'; value: number; stage?: number }
  /** 폰 화면 안 내용을 value(px, 폰 화면 280px 기준)만큼 위로 스크롤 */
  | { at: number; action: 'scroll'; value: number }
  /** 지원제도 바텀시트가 올라오고 뒤 화면이 살짝 어두워진다 */
  | { at: number; action: 'openSheet' }
  /** 바텀시트가 내려간다 */
  | { at: number; action: 'closeSheet' }
  /** 아무것도 바꾸지 않고 머문다 (사이클을 늘릴 때) */
  | { at: number; action: 'hold' }

export const PREVIEW_SCRIPT: readonly PreviewScene[] = [
  { at: 700, action: 'check', taskId: 't1' },
  { at: 1300, action: 'progress', value: 0.17 },
  { at: 2000, action: 'stamp', taskId: 't2' },
  { at: 2600, action: 'check', taskId: 't2' },
  { at: 3200, action: 'progress', value: 0.24, stage: 3 },
  { at: 4000, action: 'scroll', value: 72 },
  { at: 4800, action: 'openSheet' },
  // 바텀시트가 2.5초 머문 뒤 내려간다
  { at: 7300, action: 'closeSheet' },
]

/** 마지막 장면 뒤 쉬는 시간(ms) */
export const LOOP_REST_MS = 3000

/**
 * 움직임 줄이기 설정에서 정지 화면으로 보여 줄 장면 번호 (이 장면까지 적용한 상태).
 * 바텀시트가 올라온 상태를 보여 주려고 마지막 'openSheet' 장면을 쓴다.
 */
export const STILL_SCENE_INDEX = lastIndexOf(PREVIEW_SCRIPT, 'openSheet')

function lastIndexOf(script: readonly PreviewScene[], action: PreviewScene['action']) {
  for (let i = script.length - 1; i >= 0; i--) if (script[i].action === action) return i
  return script.length - 1
}
