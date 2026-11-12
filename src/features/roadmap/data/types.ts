import type { DeadlineRule } from '../../../shared/deadline'
import type { Diagnosis } from '../../../shared/diagnosis'
import type { RouteKey } from '../../../shared/routes'

/** 로드맵 9단계 */
export type StageId =
  | 'decide'
  | 'lease'
  | 'staff'
  | 'contracts'
  | 'disposal'
  | 'demolition'
  | 'report'
  | 'tax'
  | 'after'

export interface Stage {
  id: StageId
  /** 표시 순서 (1부터) */
  order: number
  /** 사용자에게 보이는 단계 이름 */
  title: string
}

/** 항목에서 바로 이동할 수 있는 다른 기능 (src/shared/routes.ts의 키) */
export type LinkedFeature = Extract<RouteKey, 'simulator' | 'taxGuide' | 'disposal' | 'supportMatching'>

/**
 * 이 항목을 만든 기능
 * - roadmap        : 폐업 절차 자체
 * - supportMatching: 정부·공공 지원사업 신청 (지원제도 매칭 기능과 연결)
 */
export type ItemSource = 'roadmap' | 'supportMatching'

export interface ItemLink {
  label: string
  url: string
}

export interface ItemDetail {
  /** 어떻게 하는지 */
  howTo: string
  /** 어디서 하는지 (기관·누리집·장소) */
  where: string
  /** 관련 누리집 */
  links: ItemLink[]
  /** 준비물·확인할 것 */
  checklist: string[]
  /** 놓치기 쉬운 주의사항 */
  caution: string
}

export interface RoadmapItem {
  /**
   * 바뀌지 않는 ID ('단계ID.이름' 형식, 예: 'lease.notify-landlord').
   * 다른 기능이 이 ID로 참조하므로 한 번 정하면 바꾸지 않는다.
   */
  id: `${StageId}.${string}`
  stageId: StageId
  title: string
  /** 한 줄 요약 */
  summary: string
  /** 이 항목을 보여줄 조건. 없으면 항상 표시 */
  condition?: (d: Diagnosis) => boolean
  /** 마감일 규칙. 없으면 마감일 없음 */
  deadlineRule?: DeadlineRule
  /**
   * 먼저 끝나야 하는 항목 ID.
   * 가리키는 항목이 condition 때문에 숨겨졌다면 그 의존 관계는 없는 것으로 본다.
   */
  dependsOn?: string[]
  /** 의존 항목이 끝나지 않았을 때 보여줄 경고 */
  dependencyWarning?: string
  detail: ItemDetail
  linkedFeature?: LinkedFeature
  source: ItemSource
}
