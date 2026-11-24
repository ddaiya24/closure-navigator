/**
 * 매칭 결과 → 로드맵 할 일 (순수 함수).
 * 로드맵과는 공개 API(@/lib/roadmap의 RoadmapItem·RelatedLinks 타입, RoadmapPage의 extraItems·relatedLinks)로만 연결한다.
 *
 * 정리 방식 (사용자 결정 2026-11-18: 기본 항목 유지 + 상세 연결)
 * - 로드맵 기본 항목과 겹치는 제도는 새 항목을 만들지 않고, 그 기본 항목 상세에 지원제도 상세 링크만 붙인다
 * - 겹치는 기본 항목이 없는 제도만 새 할 일('단계ID.support-제도id')로 추가한다
 * - 'eligible'과 'check' 제도만 다룬다 ('check'는 제목 앞에 '(확인 필요)')
 */
import type { ItemLink, RelatedLinks, RoadmapItem, RoadmapItemId } from '@/lib/roadmap'
import { ROUTES } from '@/lib/shared/routes'
import type { ProgramMatch, SupportProgram } from '../data/types'
import type { MatchGroups } from './match'

/** 로드맵 기본 항목과 겹치는 제도 (제도 id → 기본 항목 ID). 이 제도들은 새 항목 대신 상세 링크를 붙인다 */
export const PROGRAM_ROADMAP_ITEM = {
  'hope-return-demolition': 'demolition.apply-support',
  'hope-return-consulting': 'decide.consulting',
  'yellow-umbrella-closure': 'after.yellow-umbrella',
  'self-employed-unemployment-benefit': 'after.unemployment',
} as const satisfies Record<string, RoadmapItemId>

/** 지원제도 전체를 안내하는 로드맵 기본 항목 (매칭 결과 화면 링크를 붙인다) */
export const GENERAL_SUPPORT_ITEM: RoadmapItemId = 'decide.apply-support'

const CHECK_PREFIX = '(확인 필요) '

/** 지원제도 화면에서 제도 카드로 바로 가는 주소 (카드 요소 id는 'sp-제도id') */
export function supportDetailUrl(programId: string): string {
  return `${ROUTES.supportMatching}#sp-${programId}`
}

/** 새로 추가하는 지원제도 할 일의 ID: '단계ID.support-제도id' */
export function supportRoadmapItemId(program: SupportProgram): RoadmapItem['id'] {
  return `${program.timing.stageId}.support-${program.id}`
}

/** 지원제도 하나 → 로드맵 할 일 */
export function programToRoadmapItem(program: SupportProgram, match: ProgramMatch): RoadmapItem {
  const { apply, timing } = program
  const item: RoadmapItem = {
    id: supportRoadmapItemId(program),
    stageId: timing.stageId,
    title: `${match.verdict === 'check' ? CHECK_PREFIX : ''}${timing.title}`,
    summary: program.benefit.summary,
    detail: {
      howTo:
        apply.steps.length > 0
          ? apply.steps.map((step, i) => `${i + 1}. ${step}`).join(' ')
          : '신청 순서는 공고에서 확인해 주세요.',
      where: apply.where,
      links: [
        { label: '지원제도 상세 보기', url: supportDetailUrl(program.id) },
        { label: '공식 신청 페이지', url: apply.url },
      ],
      checklist: [...apply.documents],
      caution: program.needsReview
        ? '자동 정리된 정보예요. 공고 원문을 꼭 확인하세요.'
        : '신청 전에 공고 원문에서 자격 조건을 확인하세요.',
    },
    source: 'supportMatching',
  }
  if (timing.deadlineRule) item.deadlineRule = timing.deadlineRule
  // 반대 방향 의존: 이 기본 항목들이 이 신청을 기다린다 (예: 철거 업체 계약 → 철거비 지원 신청)
  if (timing.mustBeforeItemIds && timing.mustBeforeItemIds.length > 0) item.requiredBefore = [...timing.mustBeforeItemIds]
  return item
}

export interface SupportRoadmapLinks {
  /** RoadmapPage extraItems로 넘길 새 할 일 */
  extraItems: RoadmapItem[]
  /** RoadmapPage relatedLinks로 넘길 기본 항목 상세 링크 */
  relatedLinks: RelatedLinks
}

/**
 * 매칭 결과를 로드맵 연결 정보로 바꾼다.
 * @param groups matchAll 결과 (모집이 끝난 사업은 이미 빠져 있다). 'ineligible'은 쓰지 않는다
 */
export function toRoadmapItems(
  groups: Pick<MatchGroups, 'eligible' | 'check'>,
  programs: readonly SupportProgram[],
): SupportRoadmapLinks {
  const byId = new Map(programs.map((p) => [p.id, p]))
  const extraItems: RoadmapItem[] = []
  const relatedLinks: Record<string, ItemLink[]> = {}
  const addLink = (itemId: string, link: ItemLink) => (relatedLinks[itemId] ??= []).push(link)

  const matches = [...groups.eligible, ...groups.check]
  for (const match of matches) {
    const program = byId.get(match.programId)
    if (!program) continue
    const baseItem = (PROGRAM_ROADMAP_ITEM as Record<string, RoadmapItemId>)[program.id]
    if (baseItem) {
      const prefix = match.verdict === 'check' ? CHECK_PREFIX : ''
      addLink(baseItem, { label: `${prefix}${program.name} 자세히 보기`, url: supportDetailUrl(program.id) })
    } else {
      extraItems.push(programToRoadmapItem(program, match))
    }
  }

  if (matches.length > 0) {
    addLink(GENERAL_SUPPORT_ITEM, { label: `내 상황에 맞는 지원제도 ${matches.length}개 보기`, url: ROUTES.supportMatching })
  }

  return { extraItems, relatedLinks }
}
