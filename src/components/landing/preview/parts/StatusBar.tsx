/** 폰 상태 표시줄: 왼쪽 시간, 오른쪽 신호 막대·배터리 (단순한 사각형) */
export function StatusBar({ time }: { time: string }) {
  return (
    <div className="flex h-[42px] items-center justify-between px-6 pt-1 text-ink-muted">
      <span className="text-[12px] leading-4 font-semibold tabular-nums">{time}</span>
      <span className="flex items-center gap-1.5">
        <span className="flex items-end gap-[2px]">
          {[4, 6, 8, 10].map((h) => (
            <span key={h} className="w-[3px] rounded-[1px] bg-ink-muted" style={{ height: h }} />
          ))}
        </span>
        <span className="flex items-center">
          <span className="flex h-[10px] w-[20px] rounded-[3px] border border-ink-muted p-[1.5px]">
            <span className="h-full w-[70%] rounded-[1px] bg-ink-muted" />
          </span>
          <span className="ml-[1px] h-[4px] w-[1.5px] rounded-r-[1px] bg-ink-muted" />
        </span>
      </span>
    </div>
  )
}
