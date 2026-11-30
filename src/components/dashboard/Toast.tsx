'use client'

/** 화면 읽기 프로그램도 읽도록 상태 알림 영역은 늘 두고, 내용만 바꾼다 */
export function Toast({ message }: { message: string | null }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4"
    >
      {message && (
        <p className="rounded-full bg-ink px-5 py-3 text-sm font-medium text-white shadow-[0_6px_20px_rgba(0,0,0,0.18)]">
          {message}
        </p>
      )}
    </div>
  )
}
