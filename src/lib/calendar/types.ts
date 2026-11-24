export const CATEGORIES = { admin:'행정·신고', finance:'정산·세무', support:'지원·상담', other:'기타' } as const
export type Category = keyof typeof CATEGORIES
export interface ScheduleInput {
  title: string
  date: string
  description: string
  category: Category
  completed: boolean
  is_important: boolean
}
export interface PersonalSchedule extends ScheduleInput {
  id: string
  createdAt: string
  updatedAt: string
}
export type RoadmapStatus = 'todo' | 'doing' | 'done' | 'skipped'
export interface RoadmapSchedule extends ScheduleInput {
  source: 'roadmap'
  /** Original item.id, never a regenerated calendar UUID. */
  id: string
  status: RoadmapStatus
  originalDate: string
  adjusted: boolean
  recommended: boolean
}
export type CalendarSchedule = (PersonalSchedule & {source:'personal'}) | RoadmapSchedule
export interface ScheduleRepository {
  read(): Promise<PersonalSchedule[]>
  write(rows: PersonalSchedule[]): Promise<void>
}
