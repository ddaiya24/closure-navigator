import { STORAGE_KEY as SCHEDULES_KEY, PREFERENCES_KEY as SCHEDULE_PREFERENCES_KEY } from '@/lib/calendar'
import { DRAFT_KEY as COMMUNITY_DRAFT_KEY, STORAGE_KEY as COMMUNITY_KEY } from '@/lib/community/local'
import { DISPOSAL_STORAGE_KEY } from '@/lib/disposal'
import { createLocalStorageRepository } from '@/lib/finance'
import { STORAGE_KEY as FINANCE_KEY } from '@/lib/finance/services/financeStorage'
import { ROADMAP_PROGRESS_STORAGE_KEY, saveRoadmapProgress } from '@/lib/roadmap/store/progressStore'
import { SUPPORT_CALENDAR_STORAGE_KEY, SUPPORT_ESTIMATE_STORAGE_KEY, saveExtraInfo } from '@/lib/support'
import { SUPPORT_CHECKLIST_STORAGE_KEY } from '@/lib/support/store/checklistStore'
import { SUPPORT_CONFIRMED_STORAGE_KEY } from '@/lib/support/store/confirmedStore'
import { DIAGNOSIS_STORAGE_KEY, saveDiagnosis } from '@/lib/shared/diagnosis'
import {
  DEMO_DIAGNOSIS,
  DEMO_SCHEDULES,
  DEMO_SUPPORT_EXTRA,
  buildDemoCommunity,
  buildDemoFinanceState,
  buildDemoRoadmapProgress,
} from './scenario'

/**
 * 가상 사례(볕들카페)를 이 브라우저에 불러온다 (2026-12-03). 랜딩 맨 아래 '가상 사례 불러오기' 버튼이 부른다.
 * - 진단 · 로드맵 진행 · 지원제도 추가 질문 · 재무 · 캘린더 일정 · 커뮤니티(로컬 체험 모드)를 가상 사례로 바꾼다
 * - 이전 사례에서 계산해 둔 값(지원금 추정·지원 일정·서류 체크·지원제도 확정·사진 정리·판매글 초안)은 지워 새로 계산되게 한다
 * - 커뮤니티 DB 모드의 글은 서버 DB에 있으므로 여기서 쓰지 않는다 (scripts/community/seed-demo-posts.mjs)
 * 브라우저에서만 부른다.
 */
export async function loadDemoScenario(): Promise<void> {
  const storage = window.localStorage
  for (const key of [SUPPORT_ESTIMATE_STORAGE_KEY, SUPPORT_CALENDAR_STORAGE_KEY, SUPPORT_CHECKLIST_STORAGE_KEY, SUPPORT_CONFIRMED_STORAGE_KEY, DISPOSAL_STORAGE_KEY, COMMUNITY_DRAFT_KEY, SCHEDULE_PREFERENCES_KEY]) {
    storage.removeItem(key)
  }
  saveDiagnosis(DEMO_DIAGNOSIS)
  saveRoadmapProgress(buildDemoRoadmapProgress())
  saveExtraInfo(DEMO_SUPPORT_EXTRA)
  await createLocalStorageRepository().save(buildDemoFinanceState())
  storage.setItem(SCHEDULES_KEY, JSON.stringify(DEMO_SCHEDULES))
  storage.setItem(COMMUNITY_KEY, JSON.stringify(buildDemoCommunity()))
}

/** 이 브라우저에 사용자가 입력한 데이터가 있는지 (덮어쓰기 전에 물어보기용) */
export function hasSavedData(): boolean {
  try {
    const storage = window.localStorage
    return [DIAGNOSIS_STORAGE_KEY, ROADMAP_PROGRESS_STORAGE_KEY, FINANCE_KEY, SCHEDULES_KEY, COMMUNITY_KEY].some((key) => storage.getItem(key) !== null)
  } catch {
    return false
  }
}
