import type { ItemStatus } from './progress'

/**
 * 할 일 줄에서 상태를 빠르게 바꾸는 규칙 (순수 함수, 2026-11-30).
 * 상태 값(todo/doing/done/skipped)과 저장 형식은 그대로 쓰고, 어떤 값으로 바꿀지만 정한다.
 */

/** 체크박스를 눌렀을 때의 다음 상태: 완료면 미완료로, 그 밖(미완료·진행 중·해당 없음)은 완료로 */
export function nextCheckboxStatus(current: ItemStatus): ItemStatus {
  return current === 'done' ? 'todo' : 'done'
}

/** '⋯' 메뉴에서 고를 수 있는 상태 */
export type MenuStatus = Extract<ItemStatus, 'doing' | 'skipped'>

export const MENU_STATUSES: readonly MenuStatus[] = ['doing', 'skipped']

/** 메뉴에서 고른 상태: 이미 그 상태면 다시 눌러 해제(미완료), 아니면 그 상태로 */
export function nextMenuStatus(current: ItemStatus, chosen: MenuStatus): ItemStatus {
  return current === chosen ? 'todo' : chosen
}

/**
 * 체크박스 모양: 완료 = 체크, 진행 중 = 반쯤 참, 해당 없음 = 회색 대시, 미완료 = 빈 원.
 * 화면 읽기 프로그램에는 완료 = 체크됨, 진행 중 = 일부 체크됨(mixed), 그 밖 = 체크 안 됨으로 알린다.
 */
export type CheckboxMark = 'checked' | 'half' | 'dash' | 'empty'

export function checkboxMark(status: ItemStatus): CheckboxMark {
  switch (status) {
    case 'done':
      return 'checked'
    case 'doing':
      return 'half'
    case 'skipped':
      return 'dash'
    case 'todo':
      return 'empty'
  }
}
