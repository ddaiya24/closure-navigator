/**
 * '다가오는 일정' 표: 로드맵 할 일(캘린더와 같은 변환 결과)과 캘린더 개인 일정을 합쳐 가까운 순으로 고른다.
 * 캘린더 화면과 같은 분류(행정·신고 / 정산·세무 / 지원·상담 / 기타)를 쓴다.
 */

export type ScheduleCategory = 'admin' | 'finance' | 'support' | 'other'
export type ScheduleStatus = 'todo' | 'doing' | 'done' | 'skipped'

export interface DashboardSchedule {
  id: string
  title: string
  /** YYYY-MM-DD */
  date: string
  category: ScheduleCategory
  status: ScheduleStatus
  source: 'roadmap' | 'personal'
}

/** 기본으로 보여 줄 줄 수 */
export const UPCOMING_LIMIT = 5

/**
 * 끝나지 않은(완료·해당 없음 제외) 일정 중 오늘 이후 것을 날짜 순으로 최대 limit개.
 * 날짜가 같으면 진행 중인 것, 그다음 로드맵 할 일, 그다음 제목 순.
 * 마감이 지난 할 일은 로드맵 카드의 '마감 지남' 숫자로 따로 보여 주므로 여기서는 뺀다.
 */
export function pickUpcomingSchedules(
  rows: readonly DashboardSchedule[],
  today: string,
  limit: number = UPCOMING_LIMIT,
): DashboardSchedule[] {
  return rows
    .filter((row) => row.status !== 'done' && row.status !== 'skipped' && row.date >= today)
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        Number(b.status === 'doing') - Number(a.status === 'doing') ||
        Number(b.source === 'roadmap') - Number(a.source === 'roadmap') ||
        a.title.localeCompare(b.title, 'ko'),
    )
    .slice(0, limit)
}
