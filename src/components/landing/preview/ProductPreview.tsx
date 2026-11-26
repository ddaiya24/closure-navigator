import type { PreviewContent } from './previewContent'
import type { PreviewState } from './previewState'
import s from './preview.module.css'
import { AppBar } from './parts/AppBar'
import { ProgressBar } from './parts/ProgressBar'
import { StatusBar } from './parts/StatusBar'
import { SupportSheet } from './parts/SupportSheet'
import { TaskRow } from './parts/TaskRow'

/** 상태 표시줄 + 상단바 높이 (이 아래부터 스크롤되는 내용) */
const HEADER_HEIGHT = 86

/**
 * 폰 화면 안 내용 (상태를 받아 그리기만 한다. 재생은 usePreviewPlayer, 프레임은 PhoneFrame).
 * 가로 280 × 세로 607px 기준으로 그린다. 앱 모바일 화면의 단순화된 축소판.
 */
export function ProductPreview({ content, state }: { content: PreviewContent; state: PreviewState }) {
  const total = content.stageNames.length
  const stageName = content.stageNames[state.stage - 1] ?? ''

  return (
    <div className="relative h-full w-full bg-surface text-left text-ink">
      <StatusBar time={content.statusTime} />
      <AppBar logo={content.appBar.logo} />

      <div className="absolute inset-x-0 bottom-0 overflow-hidden" style={{ top: HEADER_HEIGHT }}>
        <div className={`${s.scroller} flex flex-col gap-4 px-3.5 pt-1 pb-24`} style={{ transform: `translateY(${-state.scroll}px)` }}>
          <section className="flex flex-col gap-2.5 rounded-[16px] bg-brand-900 p-4 text-white">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-display text-[14px] leading-5 font-bold">{content.title}</span>
              <span className="font-display text-[11.5px] leading-4 font-bold text-brand-200 tabular-nums">
                {total}단계 중 {state.stage}단계
              </span>
            </div>
            <ProgressBar value={state.progress} tone="onDark" />
            <span className="text-[11.5px] leading-4 text-brand-200">지금 단계 · {stageName}</span>
          </section>

          <section className="flex flex-col gap-2">
            <span className="px-1 font-display text-[13px] leading-5 font-bold">{content.tasksTitle}</span>
            <ul className="divide-y divide-line rounded-[14px] border border-line bg-card">
              {content.tasks.map((task) => (
                <TaskRow
                  key={task.id}
                  name={task.name}
                  agency={task.agency}
                  deadlineLabel={task.deadlineLabel}
                  today={task.today}
                  checked={state.checked.includes(task.id)}
                  stamped={state.stamped.includes(task.id)}
                />
              ))}
            </ul>
          </section>
        </div>
      </div>

      <div className={`${s.dim} absolute inset-0 z-[1]`} data-open={state.sheetOpen ? 'true' : 'false'} />
      <SupportSheet {...content.support} open={state.sheetOpen} />
    </div>
  )
}
