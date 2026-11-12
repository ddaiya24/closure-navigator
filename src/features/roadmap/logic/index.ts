/**
 * 로드맵 계산 로직 (순수 함수만 둔다. UI·React 의존 금지).
 * 각 함수에는 같은 폴더에 *.test.ts 테스트를 붙인다.
 */
export { buildRoadmap, type RoadmapStageGroup } from './buildRoadmap'
export { checkDependencies, type DependencyCheck } from './dependencies'
export { getItemStatus, isFinished, setItemStatus, type ItemStatus, type RoadmapProgress } from './progress'
