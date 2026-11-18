import { describe, expect, it } from 'vitest'
import {
  ITEM_STATUS_LABELS,
  getCheckedItems,
  getItemStatus,
  sanitizeProgress,
  setItemStatus,
  toggleChecklistItem,
  type RoadmapProgress,
} from '../logic/progress'

describe('상태 라벨', () => {
  it('네 가지 상태에 한국어 라벨이 있다', () => {
    expect(ITEM_STATUS_LABELS).toEqual({ todo: '미완료', doing: '진행 중', done: '완료', skipped: '해당 없음' })
  })
})

describe('setItemStatus', () => {
  it('기록이 없는 항목은 todo로 본다', () => {
    expect(getItemStatus({}, 'lease.notify-landlord')).toBe('todo')
  })

  it('상태와 바뀐 날짜를 기록하고, 원래 객체는 바꾸지 않는다', () => {
    const before: RoadmapProgress = {}
    const after = setItemStatus(before, 'lease.notify-landlord', 'doing', '2026-11-12')
    expect(after['lease.notify-landlord']).toEqual({ status: 'doing', updatedAt: '2026-11-12', checked: [] })
    expect(before).toEqual({})
  })

  it('상태가 바뀔 때만 날짜를 새로 쓰고, 체크 상태는 유지한다', () => {
    let p = setItemStatus({}, 'a', 'doing', '2026-11-01')
    p = toggleChecklistItem(p, 'a', '신분증', '2026-11-02')
    p = setItemStatus(p, 'a', 'done', '2026-11-03')
    expect(p.a).toEqual({ status: 'done', updatedAt: '2026-11-03', checked: ['신분증'] })
  })

  it('같은 상태로 바꾸면 같은 객체를 돌려준다 (저장하지 않음)', () => {
    const p = setItemStatus({}, 'a', 'done', '2026-11-01')
    expect(setItemStatus(p, 'a', 'done', '2026-11-05')).toBe(p)
  })
})

describe('toggleChecklistItem', () => {
  it('준비물 체크를 켜고 끄며, 상태 날짜는 바꾸지 않는다', () => {
    let p = setItemStatus({}, 'a', 'doing', '2026-11-01')
    p = toggleChecklistItem(p, 'a', '신분증', '2026-11-05')
    p = toggleChecklistItem(p, 'a', '임대차 계약서', '2026-11-05')
    expect(getCheckedItems(p, 'a')).toEqual(['신분증', '임대차 계약서'])
    p = toggleChecklistItem(p, 'a', '신분증', '2026-11-06')
    expect(getCheckedItems(p, 'a')).toEqual(['임대차 계약서'])
    expect(p.a?.updatedAt).toBe('2026-11-01')
  })

  it('기록이 없던 항목을 체크하면 todo 상태로 만든다', () => {
    expect(toggleChecklistItem({}, 'a', '신분증', '2026-11-05').a).toEqual({
      status: 'todo',
      updatedAt: '2026-11-05',
      checked: ['신분증'],
    })
  })
})

describe('sanitizeProgress', () => {
  it('올바른 항목만 남긴다', () => {
    expect(
      sanitizeProgress({
        ok: { status: 'done', updatedAt: '2026-11-12', checked: ['신분증', 3] },
        badStatus: { status: 'finished', updatedAt: '2026-11-12', checked: [] },
        noDate: { status: 'done', checked: [] },
        noChecked: { status: 'skipped', updatedAt: '2026-11-12' },
        notObject: 'done',
      }),
    ).toEqual({
      ok: { status: 'done', updatedAt: '2026-11-12', checked: ['신분증'] },
      noChecked: { status: 'skipped', updatedAt: '2026-11-12', checked: [] },
    })
  })

  it('객체가 아니면 빈 객체', () => {
    expect(sanitizeProgress(null)).toEqual({})
    expect(sanitizeProgress([])).toEqual({})
    expect(sanitizeProgress('x')).toEqual({})
  })
})
