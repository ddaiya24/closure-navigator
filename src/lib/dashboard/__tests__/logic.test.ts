import { describe, expect, it } from 'vitest'
import type { DetectedItem, DisposalSession } from '@/lib/disposal'
import { summarizeDisposal } from '../logic/disposal'
import { pickUpcomingSchedules, type DashboardSchedule } from '../logic/schedules'
import { buildSparkline } from '../logic/sparkline'

const row = (patch: Partial<DashboardSchedule> & Pick<DashboardSchedule, 'id' | 'date'>): DashboardSchedule => ({
  title: patch.id,
  category: 'admin',
  status: 'todo',
  source: 'roadmap',
  ...patch,
})

describe('다가오는 일정', () => {
  const today = '2026-11-30'

  it('끝난 일정과 지난 일정을 빼고 날짜 순으로', () => {
    const picked = pickUpcomingSchedules(
      [
        row({ id: 'c', date: '2026-12-15' }),
        row({ id: 'done', date: '2026-12-01', status: 'done' }),
        row({ id: 'skipped', date: '2026-12-01', status: 'skipped' }),
        row({ id: 'past', date: '2026-11-29' }),
        row({ id: 'a', date: '2026-11-30' }),
      ],
      today,
    )
    expect(picked.map((r) => r.id)).toEqual(['a', 'c'])
  })

  it('같은 날이면 진행 중 → 로드맵 할 일 → 개인 일정', () => {
    const picked = pickUpcomingSchedules(
      [
        row({ id: '개인', date: today, source: 'personal' }),
        row({ id: '로드맵', date: today }),
        row({ id: '진행 중', date: today, status: 'doing', source: 'personal' }),
      ],
      today,
    )
    expect(picked.map((r) => r.id)).toEqual(['진행 중', '로드맵', '개인'])
  })

  it('최대 개수만큼만', () => {
    const rows = Array.from({ length: 8 }, (_, i) => row({ id: `r${i}`, date: `2026-12-0${i + 1}` }))
    expect(pickUpcomingSchedules(rows, today, 5)).toHaveLength(5)
  })
})

const item = (id: string, quantity: number): DetectedItem => ({
  id,
  photoIndex: 0,
  name: id,
  category: '테이블',
  quantity,
  material: null,
  conditionScore: 8,
  conditionReason: '',
  confidence: 'high',
  searchQuery: id,
  boxes: [],
})

const session = (patch: Partial<DisposalSession>): DisposalSession => ({
  photos: [],
  analysis: {},
  items: [],
  itemsConfirmed: false,
  step: 'list',
  confirmedPrices: null,
  listings: {},
  customCovers: {},
  sales: {},
  photosDropped: false,
  updatedAt: '2026-11-30T00:00:00.000Z',
  ...patch,
})

const photo = {
  id: 'p1',
  fileName: 'a.jpg',
  originalBytes: 1,
  width: 1,
  height: 1,
  bytes: 1,
  mediaType: 'image/jpeg' as const,
  dataUrl: null,
}

describe('물품 정리 요약', () => {
  it('작업이 없으면 시작 전', () => {
    expect(summarizeDisposal(null)).toEqual({ started: false, step: 1, itemCount: 0, expectedTotal: null })
  })

  it('사진만 있으면 사진 분석 단계', () => {
    expect(summarizeDisposal(session({ photos: [photo] })).step).toBe(2)
  })

  it('품목이 있고 확정 전이면 목록 확정 단계, 수량을 더해 센다', () => {
    const result = summarizeDisposal(session({ photos: [photo], items: [item('table', 4), item('chair', 12)] }))
    expect(result.step).toBe(3)
    expect(result.itemCount).toBe(16)
    expect(result.expectedTotal).toBeNull()
  })

  it('목록 확정 후 가격 단계, 가격 확정 후 판매글 단계', () => {
    const items = [item('table', 4), item('chair', 12)]
    expect(summarizeDisposal(session({ items, itemsConfirmed: true, step: 'price' })).step).toBe(4)
    const done = summarizeDisposal(
      session({ items, itemsConfirmed: true, step: 'price', confirmedPrices: { table: 100_000, chair: 10_000 } }),
    )
    expect(done.step).toBe(5)
    // 단가 × 수량: 100,000 × 4 + 10,000 × 12
    expect(done.expectedTotal).toBe(520_000)
  })
})

describe('정산 잔액 그래프', () => {
  it('점이 2개 미만이면 그리지 않는다', () => {
    expect(buildSparkline([100], 320, 72)).toBeNull()
  })

  it('가장 큰 값이 위(여백), 가장 작은 값이 아래(높이 − 여백)', () => {
    const line = buildSparkline([0, 50, 100], 320, 72, 8)!
    expect(line.line).toBe('M0,64 L160,36 L320,8')
    expect(line.last).toEqual({ x: 320, y: 8 })
    expect(line.area.endsWith('L320,72 L0,72 Z')).toBe(true)
  })

  it('값이 모두 같으면 가운데 수평선', () => {
    expect(buildSparkline([5, 5], 100, 40)!.line).toBe('M0,20 L100,20')
  })
})
