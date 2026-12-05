/**
 * 지원제도 매칭 공개 API — 서버에서도 import 할 수 있는 부분 (React·브라우저 API 없음).
 * 화면까지 필요하면 '@/components/support'를 쓴다.
 */
export {
  ALLOWED_FIELDS,
  DIAGNOSIS_RULE_FIELDS,
  EXTRA_RULE_FIELDS,
  type EligibilityField,
  type EligibilityRule,
  type ProgramMatch,
  type ProgramOrigin,
  type ProgramVerdict,
  type RuleOp,
  type RuleResult,
  type RuleScalar,
  type RuleStatus,
  type RuleUserValue,
  type SupportApply,
  type SupportBasis,
  type SupportBenefit,
  type SupportCategory,
  type SupportClosureStatus,
  type SupportExtraInfo,
  type SupportProgram,
  type SupportTiming,
} from './data/types'
export { SUPPORT_PROGRAMS } from './data/programs'
// AI 구조화 공고 합치기 (파일 읽기는 서버 전용 '@/lib/support/server/loadStructuredPrograms')
export {
  isSameProgram,
  mergePrograms,
  parseStructuredFile,
  type AnnouncementLink,
  type MergedPrograms,
  type ParsedStructuredFile,
  type StructuredProgramEntry,
} from './logic/structuredPrograms'
export { evaluateRule, NATIONWIDE, regionMatches } from './logic/evaluate'
export { formatRegion, readClosureStatus, readFieldValue, readRegion, type RegionValue } from './logic/fieldValue'
export {
  getRecruitStatus,
  matchAll,
  matchProgram,
  PROGRAM_REGION_RULE_ID,
  type MatchGroups,
  type RecruitStatus,
} from './logic/match'
export {
  GENERAL_SUPPORT_ITEM,
  PROGRAM_ROADMAP_ITEM,
  programToRoadmapItem,
  supportDetailUrl,
  supportRoadmapItemId,
  toRoadmapItems,
  type SupportRoadmapLinks,
} from './logic/toRoadmapItems'
export {
  EMPTY_EXTRA_INFO,
  SUPPORT_EXTRA_STORAGE_KEY,
  clearExtraInfo,
  getExtraInfo,
  normalizeExtraInfo,
  saveExtraInfo,
  subscribeExtraInfo,
  updateExtraInfo,
} from './store/extraInfoStore'
// 재무 시뮬레이터 지원금 목록 (2026-12-05)
export { toSubsidyRecords } from './logic/toSubsidyRecords'
// 사용자가 확정한 지원제도 (2026-12-05)
export { applyConfirmed, originalMatch } from './logic/confirmed'
export {
  EMPTY_CONFIRMED,
  SUPPORT_CONFIRMED_STORAGE_KEY,
  getConfirmed,
  setConfirmedIn,
  setSupportConfirmed,
  subscribeConfirmed,
  type SupportConfirmed,
} from './store/confirmedStore'
export {
  estimateMatches,
  estimateProgram,
  getExpectedSupport,
  type EstimateBasis,
  type EstimateItem,
  type ExcludedProgram,
  type SupportEstimate,
} from './logic/estimate'
export {
  SUPPORT_ESTIMATE_STORAGE_KEY,
  getStoredSupportEstimate,
  saveSupportEstimate,
  type StoredSupportEstimate,
} from './store/estimateStore'
export {
  calendarSyncMarker,
  getSupportCalendarEvents,
  programCalendarEvents,
  toCalendarEvents,
  toCalendarScheduleInput,
  type CalendarScheduleInput,
  type SupportCalendarEvent,
  type SupportCalendarEventKind,
} from './logic/calendarEvents'
export {
  SUPPORT_CALENDAR_STORAGE_KEY,
  getStoredSupportCalendarEvents,
  saveSupportCalendarEvents,
} from './store/calendarEventsStore'
