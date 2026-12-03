import { describe, expect, it } from 'vitest'
import { ENTRANCE_ORDER, entranceDelay, entranceMode, scheduleRowDelay } from '../logic/entrance'

describe('대시보드 등장 순서와 시간', () => {
  it('인사 문구 → 로드맵 → 정산 → 지원금 → 일정 → 물품 → 커뮤니티', () => {
    expect(ENTRANCE_ORDER).toEqual(['greeting', 'roadmap', 'settlement', 'support', 'schedule', 'disposal', 'community'])
  })

  it('처음 들어오면 0.07초 간격', () => {
    expect(ENTRANCE_ORDER.map((key) => entranceDelay(key, 'full'))).toEqual([0, 60, 120, 180, 240, 300, 360])
  })

  it('다시 들어오면 간격 없음', () => {
    expect(ENTRANCE_ORDER.map((key) => entranceDelay(key, 'quick'))).toEqual([0, 0, 0, 0, 0, 0, 0])
  })

  it('일정 표 행은 일정 카드가 떠오르기 시작하고 0.2초 뒤(0.24 + 0.2초)부터 0.04초 간격', () => {
    expect([0, 1, 4].map((i) => scheduleRowDelay(i, 'full'))).toEqual([440, 480, 600])
    expect(scheduleRowDelay(0, 'quick')).toBeNull()
  })

  it('페이지를 새로 불러왔으면(첫 방문·새로고침) full, 앱 안에서 다시 들어왔으면 quick', () => {
    expect(entranceMode(false)).toBe('full')
    expect(entranceMode(true)).toBe('quick')
  })
})
