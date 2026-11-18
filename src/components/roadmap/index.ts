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
export * from '@/lib/roadmap'
