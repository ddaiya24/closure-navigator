/**
 * 휴대폰 미리보기에 보이는 내용 (화면 글자·숫자만). 연출 순서는 previewScript.ts.
 *
 * - 단계 이름·수, 할 일 이름, 지원제도 이름·운영 기관은 앱의 실제 데이터(공개 API)에서 가져오고,
 *   찾지 못하면 fallback 값을 쓴다.
 * - 담당 기관 태그, 마감 라벨, 지원 내용, 적합도, 처음 진행률은 예시 값이다 (화면 읽기 프로그램용 숨김 문장에 '예시'임을 밝힌다).
 *
 * 이 파일은 서버(src/app/page.tsx)에서만 import 한다: 로드맵·지원제도 데이터 전체가 브라우저 코드에 실리지 않게,
 * 홈 화면이 만든 PREVIEW_CONTENT를 <HeroPhone content={…} />로 넘긴다.
 */
import { STAGES, buildDefaultRoadmap, type RoadmapItemId } from '@/lib/roadmap'
import { DEMO_DIAGNOSIS } from '@/lib/shared/demo/scenario'
import { SUPPORT_PROGRAMS } from '@/lib/support'

export interface PreviewTask {
  /** 미리보기 안에서만 쓰는 ID (previewScript.ts의 taskId) */
  id: string
  name: string
  /** 담당 기관 태그 */
  agency: string
  /** 날짜 도장 글자 (폰 화면이 좁아 짧게) */
  deadlineLabel: string
  /** 오늘 마감이면 진한 도장 (date-stamp--today) */
  today?: boolean
}

export interface PreviewSupport {
  name: string
  provider: string
  /** 지원 내용 한 줄 */
  summary: string
  /** 적합도 배지 */
  fitLabel: string
  deadlineLabel: string
  /** 바텀시트 아래 초록 버튼 */
  actionLabel: string
}

export interface PreviewContent {
  /** 폰 상태 표시줄 시간 */
  statusTime: string
  /** 앱 상단바 */
  appBar: { logo: string }
  /** 요약 카드 */
  title: string
  /** 단계 이름 (1단계부터 순서대로). 길이가 'N단계 중 M단계'의 N */
  stageNames: string[]
  /** 처음 보이는 현재 단계 번호 (1부터)와 진행률 (0~1). 장면 'progress'가 바꾼다 */
  initialStage: number
  initialProgress: number
  /** 할 일 목록 제목과 할 일 */
  tasksTitle: string
  tasks: PreviewTask[]
  support: PreviewSupport
}

/** 할 일: 실제 로드맵 항목 ID가 있으면 그 이름을 쓴다 */
const TASKS: (Omit<PreviewTask, 'name'> & { roadmapItemId?: RoadmapItemId; fallbackName: string })[] = [
  { id: 't1', roadmapItemId: 'decide.check-finances', fallbackName: '자금 정리하기', agency: '내 장부', deadlineLabel: 'D-1' },
  { id: 't2', roadmapItemId: 'lease.review-contract', fallbackName: '임대차 계약서 확인하기', agency: '건물주', deadlineLabel: 'D-3' },
  { id: 't3', roadmapItemId: 'lease.notify-landlord', fallbackName: '건물주에게 해지 통보하기', agency: '건물주', deadlineLabel: '오늘', today: true },
  { id: 't4', roadmapItemId: 'decide.consulting', fallbackName: '사업정리 컨설팅 받기', agency: '소진공', deadlineLabel: 'D-5' },
  { id: 't5', roadmapItemId: 'lease.restoration-scope', fallbackName: '원상복구 범위 합의하기', agency: '건물주', deadlineLabel: 'D-8' },
  { id: 't6', roadmapItemId: 'staff.inform', fallbackName: '직원에게 폐업 계획 알리기', agency: '직원', deadlineLabel: 'D-10' },
  { id: 't7', roadmapItemId: 'contracts.utilities', fallbackName: '전기·가스·수도 정산하기', agency: '한전·가스', deadlineLabel: 'D-14' },
]

const SUPPORT_ID = 'hope-return-demolition'

function roadmapTitles(): Map<string, string> {
  try {
    const groups = buildDefaultRoadmap(DEMO_DIAGNOSIS)
    return new Map(groups.flatMap((g) => g.items.map((item) => [item.id, item.title] as const)))
  } catch {
    return new Map()
  }
}

function buildContent(): PreviewContent {
  const titles = roadmapTitles()
  const program = SUPPORT_PROGRAMS.find((p) => p.id === SUPPORT_ID)
  const stageNames = STAGES.length > 0 ? STAGES.map((s) => s.title) : ['결정과 준비', '임대차 정리', '신고', '세금', '이후']

  return {
    statusTime: '9:41',
    appBar: { logo: 'Feather Close' },
    title: '나의 폐업 로드맵',
    stageNames,
    initialStage: Math.min(2, stageNames.length),
    initialProgress: 0.12,
    tasksTitle: '이번 주 할 일',
    tasks: TASKS.map(({ roadmapItemId, fallbackName, ...task }) => ({
      ...task,
      name: (roadmapItemId && titles.get(roadmapItemId)) || fallbackName,
    })),
    support: {
      name: program?.name ?? '희망리턴패키지 점포철거비 지원',
      provider: program?.provider ?? '소상공인시장진흥공단',
      summary: '점포 철거·원상복구 비용을 지원해요',
      fitLabel: '조건 대부분 충족',
      deadlineLabel: 'D-20',
      actionLabel: '신청 방법 보기',
    },
  }
}

export const PREVIEW_CONTENT: PreviewContent = buildContent()
