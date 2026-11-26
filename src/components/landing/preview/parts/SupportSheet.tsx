import s from '../preview.module.css'
import { DateStamp } from './DateStamp'

interface SupportSheetProps {
  name: string
  provider: string
  summary: string
  fitLabel: string
  deadlineLabel: string
  actionLabel: string
  open: boolean
}

/**
 * 추천 지원제도 바텀시트 (미리보기 축소판). open이 true가 되면 폰 화면 아래에서 올라온다.
 * 부모(폰 화면)가 position: relative여야 한다.
 * 홈 화면에서는 폰 아래 30%가 다음 섹션에 가려지므로, 시트를 화면 높이의 약 60%로 두고
 * 중요한 내용(이름·적합도·마감·버튼)을 위쪽에, 지원 내용 한 줄은 맨 아래에 둔다.
 */
export function SupportSheet({ name, provider, summary, fitLabel, deadlineLabel, actionLabel, open }: SupportSheetProps) {
  return (
    <div
      className={`${s.sheet} absolute inset-x-0 bottom-0 z-[2] flex flex-col gap-2.5 min-h-[370px] rounded-t-[20px] bg-card px-4 pt-2.5 pb-6`}
      data-open={open ? 'true' : 'false'}
    >
      <span className="mx-auto mb-1 h-1 w-9 rounded-full bg-line-strong" />
      <span className="text-[11px] leading-4 font-medium text-brand-700">추천 지원제도</span>
      <div className="flex flex-col gap-0.5">
        <span className="font-display text-[15px] leading-5 font-bold text-ink">{name}</span>
        <span className="text-[12px] leading-4 text-ink-muted">{provider}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] leading-4 font-medium text-brand-700">{fitLabel}</span>
        <DateStamp label={deadlineLabel} stamped />
      </div>
      <span className="mt-1 flex h-9 items-center justify-center rounded-full bg-brand-600 font-display text-[13px] font-semibold text-white">
        {actionLabel}
      </span>
      <p className="mt-1 text-[12px] leading-[18px] text-ink-soft">{summary}</p>
    </div>
  )
}
