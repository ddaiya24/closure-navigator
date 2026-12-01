'use client'

/**
 * 화면 아래 가운데에 잠깐 뜨는 작은 안내 (브라우저 alert 대신). AppShell이 하나만 그린다 → useAppToast()로 띄운다.
 * - 좁은 화면: 하단 탭 바 위에 / 넓은 화면: 사이드바를 뺀 본문 가운데
 * - 화면 읽기 프로그램도 읽도록 상태 알림 영역은 늘 두고, 내용만 바꾼다
 */
export function Toast({ message, withNav }: { message: string | null; withNav: boolean }) {
  const position = withNav ? 'bottom-[calc(5rem+env(safe-area-inset-bottom))] md:bottom-6 md:left-[92px]' : 'bottom-6'
  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-0 z-50 flex justify-center px-4 ${position}`}
    >
      {message && (
        <p className="rounded-full bg-ink px-5 py-3 text-sm font-medium text-white shadow-[0_6px_20px_rgba(0,0,0,0.18)]">
          {message}
        </p>
      )}
    </div>
  )
}
