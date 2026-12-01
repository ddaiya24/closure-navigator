import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { Category as PostCategory } from '@/lib/community/types'
import { CATEGORIES as POST_CATEGORIES } from '@/lib/community/types'
import {
  dDayText,
  DISPOSAL_STEPS,
  formatRelativeTime,
  formatShortDate,
  formatWon,
  type DashboardSchedule,
  type DisposalOverview,
  type ScheduleCategory,
} from '@/lib/dashboard'
import { daysBetween } from '@/lib/shared/deadline'
import { ROUTES } from '@/lib/shared/routes'
import type { RecentPosts } from './hooks/useDashboardSources'
import type { EntranceStyle } from './hooks/useEntrance'
import { CARD_MIN_HEIGHT } from './cardHeights'
import { Card, CardHeader, EmptyBox, PillLink, TextLink } from './ui'

/* ───────── 4. 다가오는 일정 ───────── */

/** 캘린더 화면과 같은 분류 이름 */
const CATEGORY_LABEL: Record<ScheduleCategory, string> = {
  admin: '행정·신고',
  finance: '정산·세무',
  support: '지원·상담',
  other: '기타',
}

const CATEGORY_CLASS: Record<ScheduleCategory, string> = {
  admin: 'bg-brand-50 text-brand-700',
  finance: 'bg-warn-soft text-warn',
  support: 'bg-raised text-brand-500',
  other: 'bg-raised text-ink-soft',
}

/** 일정 행을 눌렀을 때 갈 곳: 로드맵 할 일은 로드맵의 그 줄(단계를 골라 스크롤), 개인 일정은 캘린더 */
function scheduleHref(row: DashboardSchedule): string {
  return row.source === 'roadmap' ? `${ROUTES.roadmap}#rm-item-${row.id}` : ROUTES.calendar
}

export function ScheduleCard({
  rows,
  today,
  hasSource,
  motion,
  rowMotion,
}: {
  rows: DashboardSchedule[]
  today: string
  /** 진단 정보나 개인 일정이 있는지 (없으면 진단 안내) */
  hasSource: boolean
  motion?: EntranceStyle
  /** 표 행 등장 효과 (행 번호 → 클래스·지연) */
  rowMotion?: (rowIndex: number) => EntranceStyle
}) {
  const router = useRouter()
  return (
    <Card
      labelledBy="dash-schedule"
      href={ROUTES.calendar}
      className={`${CARD_MIN_HEIGHT.schedule} lg:col-span-2 ${motion?.className ?? ''}`}
      style={motion?.style}
    >
      <CardHeader id="dash-schedule" title="다가오는 일정" href={ROUTES.calendar} linkLabel="캘린더로 이동">
        <p className="text-sm text-ink-soft">로드맵 할 일과 캘린더 일정을 가까운 순으로 보여 줘요</p>
      </CardHeader>

      {rows.length === 0 ? (
        hasSource ? (
          <EmptyBox action={<PillLink href={ROUTES.calendar} variant="outline">캘린더 열기</PillLink>}>
            앞으로 남은 일정이 없어요
          </EmptyBox>
        ) : (
          <EmptyBox action={<PillLink href={ROUTES.roadmap}>상황 진단 시작하기</PillLink>}>
            상황 진단을 하면 할 일의 마감일이 여기에 모여요
          </EmptyBox>
        )
      ) : (
        <div className="-mx-6 overflow-x-auto px-6">
          <table className="w-full min-w-[520px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line text-xs text-ink-muted">
                <th scope="col" className="py-3 pr-4 font-medium">할 일</th>
                <th scope="col" className="px-3 py-3 font-medium whitespace-nowrap">날짜</th>
                <th scope="col" className="px-3 py-3 font-medium whitespace-nowrap">분류</th>
                <th scope="col" className="px-3 py-3 font-medium whitespace-nowrap">상태</th>
                <th scope="col" className="py-3 pl-3 text-right font-medium whitespace-nowrap">D-day</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-sm">
              {rows.map((row, index) => {
                const daysLeft = daysBetween(today, row.date)
                const doing = row.status === 'doing'
                const href = scheduleHref(row)
                const appear = rowMotion?.(index)
                return (
                  // 행 어디를 눌러도 이동 (키보드·화면 읽기는 제목 링크로). 마우스를 올리면 0.15초 동안 연한 초록 바탕
                  <tr
                    key={`${row.source}:${row.id}`}
                    data-card-nav-ignore
                    className={`cursor-pointer transition-colors duration-150 ease-out hover:bg-[#E3EFE8] ${appear?.className ?? ''}`}
                    style={appear?.style}
                    onClick={(event) => {
                      if ((event.target as HTMLElement).closest('a')) return
                      router.push(href)
                    }}
                  >
                    <td className="py-3.5 pr-4 font-semibold text-ink">
                      <Link href={href} className="app-focus rounded">
                        {row.title}
                      </Link>
                    </td>
                    <td className="tabular px-3 py-3.5 whitespace-nowrap text-ink-soft">{formatShortDate(row.date, today)}</td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${CATEGORY_CLASS[row.category]}`}>
                        {CATEGORY_LABEL[row.category]}
                      </span>
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1.5 ${doing ? 'font-medium text-brand-700' : 'text-ink-soft'}`}>
                        <span
                          aria-hidden="true"
                          className={`inline-block size-2 rounded-full ${doing ? 'bg-brand-700' : 'bg-line-strong'}`}
                        />
                        {doing ? '진행 중' : '미완료'}
                      </span>
                    </td>
                    <td
                      className={`tabular py-3.5 pl-3 text-right whitespace-nowrap ${
                        daysLeft === 0 ? 'font-bold text-danger' : 'font-semibold text-ink'
                      }`}
                    >
                      {dDayText(daysLeft)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

/* ───────── 5. 물품 정리 ───────── */

export function DisposalCard({ disposal, motion }: { disposal: DisposalOverview; motion?: EntranceStyle }) {
  return (
    <Card
      labelledBy="dash-disposal"
      href={ROUTES.disposal}
      className={`${CARD_MIN_HEIGHT.disposal} ${motion?.className ?? ''}`}
      style={motion?.style}
    >
      <CardHeader id="dash-disposal" title="물품 정리" href={ROUTES.disposal} linkLabel="물품 정리로 이동" />
      {!disposal.started ? (
        <EmptyBox action={<PillLink href={ROUTES.disposal} variant="outline">사진 올리기</PillLink>}>
          매장 사진을 올리면 처분할 물품 목록을 만들어 드려요
        </EmptyBox>
      ) : (
        <>
          <StepDots current={disposal.step} />
          <dl className="grid grid-cols-2 gap-3 border-t border-line pt-3">
            <div className="flex flex-col gap-0.5">
              <dt className="text-xs text-ink-soft">정리한 물품</dt>
              <dd className="text-figure-sm text-ink">{disposal.itemCount}개</dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-xs text-ink-soft">예상 판매 금액</dt>
              <dd className={`text-figure-sm ${disposal.expectedTotal === null ? 'text-ink-muted' : 'text-brand-700'}`}>
                {disposal.expectedTotal === null ? '가격 확정 전' : formatWon(disposal.expectedTotal)}
              </dd>
            </div>
          </dl>
        </>
      )}
    </Card>
  )
}

/** 다섯 단계 점과 선 (지난 단계·지금 단계는 초록, 지금 단계는 테두리 강조) */
function StepDots({ current }: { current: number }) {
  return (
    <ol aria-label={`물품 정리 진행 단계: ${current}단계 ${DISPOSAL_STEPS[current - 1]}`} className="grid grid-cols-5 pt-1">
      {DISPOSAL_STEPS.map((label, i) => {
        const n = i + 1
        const reached = n <= current
        const now = n === current
        return (
          <li key={label} aria-current={now ? 'step' : undefined} className="flex flex-col items-center gap-2">
            <span className="relative flex h-4 w-full items-center justify-center">
              {i > 0 && (
                <span
                  aria-hidden="true"
                  className={`absolute top-1/2 right-1/2 left-0 h-0.5 -translate-y-1/2 ${reached ? 'bg-brand-700' : 'bg-line-strong'}`}
                />
              )}
              {i < DISPOSAL_STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`absolute top-1/2 right-0 left-1/2 h-0.5 -translate-y-1/2 ${n < current ? 'bg-brand-700' : 'bg-line-strong'}`}
                />
              )}
              <span
                aria-hidden="true"
                className={`relative rounded-full ${now ? 'size-4 bg-brand-700 ring-4 ring-brand-50' : `size-3.5 ${reached ? 'bg-brand-700' : 'bg-line-strong'}`}`}
              />
            </span>
            <span
              className={`text-center text-[11px] leading-tight ${now ? 'font-bold text-brand-700' : reached ? 'text-ink-soft' : 'text-ink-muted'}`}
            >
              {label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/* ───────── 6. 커뮤니티 최근 글 ───────── */

const POST_CATEGORY_CLASS: Record<PostCategory, string> = {
  sale: 'bg-brand-50 text-brand-700',
  buy: 'bg-brand-50 text-brand-700',
  qa: 'bg-warn-soft text-warn',
  free: 'bg-raised text-ink-soft',
}

export function CommunityCard({ recent, motion }: { recent: RecentPosts; motion?: EntranceStyle }) {
  return (
    <Card
      labelledBy="dash-community"
      href={ROUTES.community}
      className={`${CARD_MIN_HEIGHT.community} flex-1 justify-between ${motion?.className ?? ''}`}
      style={motion?.style}
    >
      <CardHeader id="dash-community" title="커뮤니티 최근 글" href={ROUTES.community} linkLabel="커뮤니티로 이동" />
      {recent.posts.length === 0 ? (
        <EmptyBox>아직 올라온 글이 없어요. 궁금한 점을 먼저 물어보세요</EmptyBox>
      ) : (
        <ul className="flex flex-col gap-1">
          {recent.posts.map((post) => (
            <li key={post.id}>
              <Link
                href={`${ROUTES.community}/${post.id}`}
                className="app-focus -mx-2 flex items-center justify-between gap-2 rounded-[var(--radius-control)] px-2 py-1.5 text-sm hover:bg-surface"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${POST_CATEGORY_CLASS[post.category]}`}
                  >
                    {POST_CATEGORIES[post.category]}
                  </span>
                  <span className="truncate font-medium text-ink">{post.title}</span>
                </span>
                <span className="shrink-0 text-xs text-ink-muted">{formatRelativeTime(post.createdAt, recent.loadedAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <TextLink href={ROUTES.community}>커뮤니티 가기 →</TextLink>
    </Card>
  )
}
