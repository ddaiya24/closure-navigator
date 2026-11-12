/**
 * 로드맵 단계 정의 데이터 (로드맵 기능 전용).
 * 실제 단계 목록은 다음 단계에서 채운다.
 */

export interface RoadmapStepDefinition {
  id: string
  /** 사용자에게 보이는 단계 이름 (한국어) */
  title: string
  /** 단계 설명 (한국어) */
  description: string
}

export const ROADMAP_STEPS: readonly RoadmapStepDefinition[] = []
