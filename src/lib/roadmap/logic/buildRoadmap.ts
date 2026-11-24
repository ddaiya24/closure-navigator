import type { Diagnosis } from '@/lib/shared/diagnosis'
import { STAGES } from '../data/stages'
import type { RoadmapItem, Stage } from '../data/types'

export interface RoadmapStageGroup {
  stage: Stage
  /** 이 단계에서 보여줄 항목 (데이터 순서, extraItems는 기본 항목 뒤) */
  items: RoadmapItem[]
}

/**
 * 진단 정보로 로드맵을 만든다.
 *
 * - condition을 통과한 항목만 남기고 단계 순서대로 묶는다. 항목이 없는 단계는 뺀다.
 * - extraItems: 다른 기능(지원제도 매칭 등)이 끼워 넣는 항목. 기본 항목과 똑같이 처리한다.
 *   ID가 겹치면 먼저 나온 항목(기본 항목)을 쓰고 경고를 남긴다.
 * - requiredBefore(반대 방향 의존): 가리킨 항목의 dependsOn에 이 항목을 덧붙인다. 결과 항목에서는 뺀다.
 * - dependsOn 정리
 *   · 조건 때문에 숨겨진 항목을 가리키면 그 의존은 없는 것으로 본다.
 *   · 존재하지 않는 ID를 가리키면 경고를 남기고 뺀다.
 *   · 순환이 생기면 순환을 만드는 연결을 끊고 경고를 남긴다.
 *   · 남은 의존이 없으면 dependencyWarning도 뺀다.
 * - 입력 데이터는 바꾸지 않는다.
 */
export function buildRoadmap(
  diagnosis: Diagnosis,
  items: readonly RoadmapItem[],
  extraItems: readonly RoadmapItem[] = [],
): RoadmapStageGroup[] {
  const validStageIds = new Set<string>(STAGES.map((stage) => stage.id))

  // 1. ID 중복 제거 (먼저 나온 항목 우선 → 기본 항목이 extraItems보다 앞선다)
  const unique = new Map<string, RoadmapItem>()
  for (const item of [...items, ...extraItems]) {
    if (unique.has(item.id)) {
      console.warn(`[roadmap] 항목 ID가 겹쳐서 나중 항목을 무시합니다: ${item.id}`)
      continue
    }
    if (!validStageIds.has(item.stageId)) {
      console.warn(`[roadmap] 알 수 없는 단계라서 항목을 무시합니다: ${item.id} (stageId: ${item.stageId})`)
      continue
    }
    unique.set(item.id, item)
  }

  // 2. 조건 필터링
  const visible = [...unique.values()].filter((item) => item.condition?.(diagnosis) ?? true)
  const visibleIds = new Set<string>(visible.map((item) => item.id))

  // 3. 의존 관계 정리: 숨겨진 항목은 조용히, 없는 항목은 경고 후 뺀다
  const deps = new Map<string, string[]>()
  for (const item of visible) {
    const kept: string[] = []
    for (const dep of item.dependsOn ?? []) {
      if (visibleIds.has(dep)) kept.push(dep)
      else if (!unique.has(dep)) console.warn(`[roadmap] 존재하지 않는 항목에 의존합니다: ${item.id} → ${dep}`)
    }
    deps.set(item.id, kept)
  }
  // 반대 방향 의존: '이 항목을 먼저 끝내야 하는 항목'에 이 항목을 덧붙인다
  for (const item of visible) {
    for (const target of item.requiredBefore ?? []) {
      const targetDeps = deps.get(target)
      if (targetDeps) {
        if (!targetDeps.includes(item.id)) deps.set(target, [...targetDeps, item.id])
      } else if (!unique.has(target)) {
        console.warn(`[roadmap] 존재하지 않는 항목보다 먼저 하도록 선언했습니다: ${item.id} → ${target}`)
      }
    }
  }
  removeCycles(visible.map((item) => item.id), deps)

  // 4. 단계별로 묶기
  return [...STAGES]
    .sort((a, b) => a.order - b.order)
    .map((stage) => ({
      stage,
      items: visible.filter((item) => item.stageId === stage.id).map((item) => withDeps(item, deps.get(item.id) ?? [])),
    }))
    .filter((group) => group.items.length > 0)
}

/** 정리된 의존 목록을 반영한 새 항목 객체 */
function withDeps(item: RoadmapItem, dependsOn: string[]): RoadmapItem {
  const { dependsOn: _old, requiredBefore: _applied, dependencyWarning, ...rest } = item
  if (dependsOn.length === 0) return rest
  return dependencyWarning ? { ...rest, dependsOn, dependencyWarning } : { ...rest, dependsOn }
}

/** 깊이 우선 탐색으로 순환을 찾아, 순환을 닫는 연결을 끊는다 (deps를 직접 고친다) */
function removeCycles(ids: string[], deps: Map<string, string[]>): void {
  const state = new Map<string, 'visiting' | 'done'>()
  const visit = (id: string, path: string[]) => {
    state.set(id, 'visiting')
    // 순환을 끊을 때는 새 배열로 바꿔 넣으므로, 지금 순회 중인 배열은 바뀌지 않는다
    for (const dep of deps.get(id) ?? []) {
      if (state.get(dep) === 'visiting') {
        console.warn(`[roadmap] 의존 관계 순환을 끊습니다: ${[...path, id, dep].join(' → ')}`)
        deps.set(id, (deps.get(id) ?? []).filter((d) => d !== dep))
      } else if (!state.has(dep)) {
        visit(dep, [...path, id])
      }
    }
    state.set(id, 'done')
  }
  for (const id of ids) if (!state.has(id)) visit(id, [])
}
