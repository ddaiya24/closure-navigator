/**
 * 폐업 로드맵 화면 공개 API (클라이언트 컴포넌트).
 * import { RoadmapPage, buildDefaultRoadmap } from '@/components/roadmap'
 *
 * ─ 화면 띄우기 (함수 prop은 클라이언트 컴포넌트에서 넘긴다 — README '다른 기능으로 이동 연결' 참고)
 *   <RoadmapPage onNavigate={(path) => router.push(path)} extraItems={SUPPORT_ITEMS} />
 *
 * 계산만 필요하면(서버 컴포넌트 포함) '@/lib/roadmap'을 쓴다.
 */
export { RoadmapPage, type RoadmapPageProps } from './RoadmapPage'
/**
 * 화면 없이 로드맵 현황만 필요할 때 (대시보드·캘린더, 2026-11-30 공개)
 *   const { progress } = useRoadmapProgress()
 *   const view = useRoadmapView(diagnosis, progress, extraItems, relatedLinks)  // 진행률·이번 주 할 일·마감 지남·항목별 마감일
 */
export { useRoadmapProgress } from './hooks/useRoadmapProgress'
export { useRoadmapView, type ItemDeadline } from './hooks/useRoadmapView'
export * from '@/lib/roadmap'
