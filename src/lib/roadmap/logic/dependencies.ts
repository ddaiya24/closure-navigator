import type { RoadmapItem } from '../data/types'
import { getItemStatus, isFinished, type RoadmapProgress } from './progress'

export interface DependencyCheck {
  /** 먼저 끝내야 할 항목이 모두 끝났으면 true */
  ok: boolean
  /** 아직 끝나지 않은 선행 항목 (dependsOn 순서) */
  blockers: RoadmapItem[]
  /** 사용자에게 보여줄 경고 문구 (ok가 false일 때만) */
  message?: string
}

/**
 * 항목을 완료하기 전에 선행 항목이 끝났는지 검사한다.
 *
 * - dependsOn 중 'done'·'skipped'가 아닌 항목이 있으면 ok: false와 경고 문구를 돌려준다.
 * - 조건 때문에 로드맵에 없는 항목(roadmapItems에 없는 항목)은 막지 않는다.
 * - 이 결과는 경고일 뿐 차단이 아니다. 상태를 바꾸지 않으며, 사용자가 확인하면
 *   setItemStatus로 그대로 완료 처리하면 된다.
 *
 * @param roadmapItems 지금 사용자 로드맵에 보이는 항목 (buildRoadmap 결과의 항목들)
 */
export function checkDependencies(
  itemId: string,
  progress: RoadmapProgress,
  roadmapItems: readonly RoadmapItem[],
): DependencyCheck {
  const byId = new Map<string, RoadmapItem>(roadmapItems.map((item) => [item.id, item]))
  const item = byId.get(itemId)
  if (!item) return { ok: true, blockers: [] }

  const blockers = (item.dependsOn ?? [])
    .map((id) => byId.get(id))
    .filter((dep): dep is RoadmapItem => dep !== undefined && !isFinished(getItemStatus(progress, dep.id)))

  if (blockers.length === 0) return { ok: true, blockers: [] }

  const message =
    item.dependencyWarning ?? `먼저 끝내야 할 항목이 있어요: ${blockers.map((dep) => dep.title).join(', ')}`
  return { ok: false, blockers, message }
}
