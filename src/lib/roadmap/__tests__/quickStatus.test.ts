import { describe, expect, it } from 'vitest'
import { ITEM_STATUSES } from '../logic/progress'
import { checkboxMark, MENU_STATUSES, nextCheckboxStatus, nextMenuStatus } from '../logic/quickStatus'

describe('체크박스로 상태 바꾸기', () => {
  it('미완료 → 완료, 완료 → 미완료', () => {
    expect(nextCheckboxStatus('todo')).toBe('done')
    expect(nextCheckboxStatus('done')).toBe('todo')
  })

  it('진행 중·해당 없음에서 누르면 완료', () => {
    expect(nextCheckboxStatus('doing')).toBe('done')
    expect(nextCheckboxStatus('skipped')).toBe('done')
  })

  it('저장된 상태 값만 돌려준다', () => {
    for (const status of ITEM_STATUSES) expect(ITEM_STATUSES).toContain(nextCheckboxStatus(status))
  })
})

describe("'⋯' 메뉴로 상태 바꾸기", () => {
  it('메뉴에는 진행 중과 해당 없음만', () => {
    expect(MENU_STATUSES).toEqual(['doing', 'skipped'])
  })

  it('고른 상태로 바꾼다', () => {
    expect(nextMenuStatus('todo', 'doing')).toBe('doing')
    expect(nextMenuStatus('done', 'skipped')).toBe('skipped')
    expect(nextMenuStatus('skipped', 'doing')).toBe('doing')
  })

  it('이미 그 상태면 해제해 미완료로', () => {
    expect(nextMenuStatus('doing', 'doing')).toBe('todo')
    expect(nextMenuStatus('skipped', 'skipped')).toBe('todo')
  })
})

describe('체크박스 모양', () => {
  it.each([
    ['done', 'checked'],
    ['doing', 'half'],
    ['skipped', 'dash'],
    ['todo', 'empty'],
  ] as const)('%s → %s', (status, mark) => {
    expect(checkboxMark(status)).toBe(mark)
  })
})
