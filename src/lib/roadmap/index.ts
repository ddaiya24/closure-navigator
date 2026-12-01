/**
 * 폐업 로드맵 공개 API — 서버에서도 import 할 수 있는 부분 (React·브라우저 API 없음).
 * 화면(RoadmapPage)까지 필요하면 '@/components/roadmap'을 쓴다 (이 파일의 내용도 함께 내보낸다).
 * 다른 기능은 이 두 index만 거친다 (src/lib/roadmap, src/components/roadmap 안쪽 파일을 직접 import 하지 않는다).
 * 여기 없는 것은 로드맵 내부 구현이라 예고 없이 바뀔 수 있다.
 *
 * ─ 로드맵에 항목 끼워 넣기 (예: 지원제도 매칭)
 *   const SUPPORT_ITEMS: RoadmapItem[] = [{ id: 'decide.hope-return', stageId: 'decide', source: 'supportMatching', ... }]
 *   <RoadmapPage extraItems={SUPPORT_ITEMS} />          // 화면에 함께 표시
 *   buildDefaultRoadmap(diagnosis, SUPPORT_ITEMS)       // 화면 없이 계산만 할 때 (기본 항목 + 추가 항목)
 *   - id는 '단계ID.이름' 형식, 기본 항목 ID와 겹치면 무시된다 (기본 항목 우선, console 경고)
 *   - dependsOn에 기본 항목 ID(ROADMAP_ITEM_IDS)를 넣으면 순서 경고를 함께 받는다
 *   - extraItems 배열은 모듈 상수나 useMemo로 만들어, 렌더링마다 새로 만들지 않는다
 *
 *   - requiredBefore에 기본 항목 ID를 넣으면 그 항목이 이 항목을 기다린다 (반대 방향 의존, 순서 경고 포함)
 *
 * ─ 기본 항목 상세에 링크 덧붙이기 (예: 지원제도 상세 링크)
 *   <RoadmapPage relatedLinks={{ 'demolition.apply-support': [{ label: '…', url: '/support#…' }] }} />
 *   attachRelatedLinks(groups, relatedLinks)          // 화면 없이 계산할 때
 *
 * ─ 기본 항목 가리키기
 *   ROADMAP_ITEM_IDS / RoadmapItemId 타입 — 오타를 타입 검사에서 잡을 수 있다
 */
import type { Diagnosis } from '@/lib/shared/diagnosis'
import { ROADMAP_ITEMS } from './data/items'
import type { RoadmapItem } from './data/types'
import { buildRoadmap, type RoadmapStageGroup } from './logic/buildRoadmap'

export type { ItemDetail, ItemLink, ItemSource, LinkedFeature, RoadmapItem, Stage, StageId } from './data/types'
export { ROADMAP_ITEM_IDS, type RoadmapItemId } from './data/itemIds'
/** 로드맵 단계 목록 (홈 화면의 'N단계' 안내 등, 2026-11-25) */
export { STAGES } from './data/stages'
export { buildRoadmap, type RoadmapStageGroup } from './logic/buildRoadmap'
export { attachRelatedLinks, isInternalUrl, type RelatedLinks } from './logic/relatedLinks'
/** 진행률·마감 통계 (대시보드의 '마감 지남 / 권장 시점 지남' 숫자, 2026-11-30) */
export {
  countOverdueByLevel,
  overdueLevel,
  THIS_WEEK_DAYS,
  type DeadlineEntry,
  type OverdueLevel,
  type ProgressRate,
  type StageProgress,
} from './logic/stats'
export type { ItemStatus, RoadmapProgress } from './logic/progress'

/**
 * 기본 항목 + 추가 항목으로 로드맵을 만든다 (화면 없이 계산만 필요할 때).
 * buildRoadmap(diagnosis, 기본 항목, extraItems)와 같다.
 */
export function buildDefaultRoadmap(
  diagnosis: Diagnosis,
  extraItems: readonly RoadmapItem[] = [],
): RoadmapStageGroup[] {
  return buildRoadmap(diagnosis, ROADMAP_ITEMS, extraItems)
}
