import { describe, expect, it } from 'vitest'
import { isDashboardReady, LOADING } from '../logic/ready'

describe('대시보드 데이터 준비', () => {
  it('화면을 이어받기 전(서버 렌더링 포함)에는 준비 전', () => {
    expect(isDashboardReady(false, [null, [], {}])).toBe(false)
  })

  it('하나라도 아직 읽는 중이면 준비 전', () => {
    expect(isDashboardReady(true, [null, LOADING, []])).toBe(false)
  })

  it('모두 읽었으면 준비됨 (빈 값·null도 읽은 결과)', () => {
    expect(isDashboardReady(true, [null, [], { posts: [] }])).toBe(true)
    expect(isDashboardReady(true, [])).toBe(true)
  })
})
