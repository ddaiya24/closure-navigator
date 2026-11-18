/**
 * 폐업 로드맵 공개 API.
 * 다른 기능은 반드시 이 파일을 통해서만 로드맵을 쓴다 (src/features/roadmap/ 안쪽 파일을 직접 import 하지 않는다).
 * 여기 없는 것은 로드맵 내부 구현이라 예고 없이 바뀔 수 있다.
 *
 * ─ 화면 띄우기 (Next.js: 클라이언트 컴포넌트에서 이동 함수를 연결한다 — README '다른 기능으로 이동 연결' 참고)
 *   <RoadmapPage onNavigate={(path) => router.push(path)} />
 *
 * ─ 로드맵에 항목 끼워 넣기 (예: 지원제도 매칭)
 *   const SUPPORT_ITEMS: RoadmapItem[] = [{ id: 'decide.hope-return', stageId: 'decide', source: 'supportMatching', ... }]
 *   <RoadmapPage extraItems={SUPPORT_ITEMS} />          // 화면에 함께 표시
 *   buildDefaultRoadmap(diagnosis, SUPPORT_ITEMS)       // 화면 없이 계산만 할 때 (기본 항목 + 추가 항목)
 *   - id는 '단계ID.이름' 형식, 기본 항목 ID와 겹치면 무시된다 (기본 항목 우선, console 경고)
 *   - dependsOn에 기본 항목 ID(ROADMAP_ITEM_IDS)를 넣으면 순서 경고를 함께 받는다
 *   - extraItems 배열은 모듈 상수나 useMemo로 만들어, 렌더링마다 새로 만들지 않는다
 *
 * ─ 기본 항목 가리키기
 *   ROADMAP_ITEM_IDS / RoadmapItemId 타입 — 오타를 타입 검사에서 잡을 수 있다
 */
import type { Diagnosis } from '../../shared/diagnosis'
import { ROADMAP_ITEMS } from './data/items'
import type { RoadmapItem } from './data/types'
import { buildRoadmap, type RoadmapStageGroup } from './logic/buildRoadmap'

export { RoadmapPage, type RoadmapPageProps } from './RoadmapPage'
export type { ItemDetail, ItemLink, ItemSource, LinkedFeature, RoadmapItem, Stage, StageId } from './data/types'
export { ROADMAP_ITEM_IDS, type RoadmapItemId } from './data/itemIds'
export { buildRoadmap, type RoadmapStageGroup } from './logic/buildRoadmap'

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
