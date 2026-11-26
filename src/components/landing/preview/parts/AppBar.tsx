/** 앱 상단바 (미리보기 축소판): 왼쪽 로고 글자, 오른쪽 메뉴 아이콘 */
export function AppBar({ logo }: { logo: string }) {
  return (
    <div className="flex h-[44px] items-center justify-between px-4">
      <span className="font-display text-[14px] leading-5 font-bold text-ink">{logo}</span>
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false">
        <path d="M3.5 6h13M3.5 10h13M3.5 14h13" stroke="var(--color-ink-soft)" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </div>
  )
}
