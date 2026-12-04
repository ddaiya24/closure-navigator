/**
 * 지원제도 매칭 화면 공개 API.
 * import { SupportPage } from '@/components/support'
 *
 * 계산만 필요하면(서버 컴포넌트 포함) '@/lib/support'를 쓴다. 이 파일은 그 내용도 함께 내보낸다.
 */
export { SupportPage } from './SupportPage'
export { RoadmapWithSupport } from './RoadmapWithSupport'
export { CalendarWithSupport } from './CalendarWithSupport'
export { FinanceWithSupport } from './FinanceWithSupport'
export { useSupportExtraInfo } from './hooks/useSupportExtraInfo'
// 판정 결과·예상 금액·로드맵 연결값을 함께 (대시보드, 2026-11-30)
export { useSupportOverview, type SupportOverview } from './hooks/useSupportOverview'
export * from '@/lib/support'
