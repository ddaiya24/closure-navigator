// 대시보드 계산의 공개 API (React에 의존하지 않는다)
export { dDayText, formatFullDate, formatManwon, formatRelativeTime, formatShortDate, formatWon } from './format'
export {
  pickUpcomingSchedules,
  UPCOMING_LIMIT,
  type DashboardSchedule,
  type ScheduleCategory,
  type ScheduleStatus,
} from './logic/schedules'
export { DISPOSAL_STEPS, summarizeDisposal, type DisposalOverview } from './logic/disposal'
export { buildSparkline, type Sparkline } from './logic/sparkline'
export { isDashboardReady, LOADING } from './logic/ready'
export {
  ENTRANCE_ORDER,
  ENTRANCE_TIMING,
  entranceDelay,
  entranceMode,
  scheduleRowDelay,
  type EntranceKey,
  type EntranceMode,
} from './logic/entrance'
export { COUNT_UP_MS, countUpValue, easeOutCubic, shouldCountUp, supportTotalCounter } from './logic/countUp'
