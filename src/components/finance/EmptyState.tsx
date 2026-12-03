import { BarChart3, FileText, Lock } from 'lucide-react'

/**
 * 재무 첫 화면 (저장된 데이터가 없을 때). Stitch 디자인 (2026-11-25).
 * 제목은 위 머리 띠(PageHero)에 있고, 여기에는 시작 방법 카드 두 개와 저장 안내만 둔다.
 */
export function EmptyState({ onStart }: { onStart: (mode: 'blank' | 'demo') => void }) {
  return (
    <div className="mx-auto max-w-[1000px] py-8 md:py-10">
      <h2 className="sr-only">시작 방법 고르기</h2>
      <div className="grid gap-6 md:grid-cols-2">
        <section className="flex flex-col gap-6 rounded-[var(--radius-panel)] border border-line bg-card p-8">
          <span className="flex size-12 items-center justify-center rounded-[var(--radius-box)] bg-raised text-brand-600">
            <FileText size={22} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="flex-1">
            <h3 className="text-card-title text-ink">내 정보 입력하기</h3>
            <p className="mt-1 text-[15px] text-ink-soft">빈 양식으로 처음부터 시작해요</p>
          </div>
          <button
            type="button"
            onClick={() => onStart('blank')}
            className="app-focus self-start rounded-full bg-brand-600 px-6 py-3 text-sm text-button text-white transition-colors hover:bg-brand-700"
          >
            직접 입력 시작하기
          </button>
        </section>

        <section className="flex flex-col gap-6 rounded-[var(--radius-panel)] border border-line bg-card p-8">
          <span className="flex size-12 items-center justify-center rounded-[var(--radius-box)] bg-raised text-brand-600">
            <BarChart3 size={22} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="flex-1">
            <h3 className="text-card-title text-ink">데모 데이터로 체험</h3>
            <p className="mt-1 text-[15px] text-ink-soft">가상 사례 &lsquo;볕들카페&rsquo;의 폐업 자금 흐름으로 먼저 둘러봐요</p>
            <p className="mt-4 rounded-[var(--radius-box)] bg-raised px-4 py-3 text-sm text-ink-soft">
              카페 · 일반과세 개인사업자 · 2027년 2월 26일 폐업 · 직원 2명 · 임대 (보증금 3,000만 원)
            </p>
          </div>
          <button
            type="button"
            onClick={() => onStart('demo')}
            className="app-focus self-start rounded-full border border-line-strong bg-card px-6 py-3 text-sm text-button text-ink transition-colors hover:border-brand-600 hover:text-brand-600"
          >
            데모 데이터로 둘러보기
          </button>
        </section>
      </div>

      <p className="mt-6 flex items-center gap-3 rounded-[var(--radius-box)] bg-raised px-6 py-4 text-sm leading-relaxed text-ink-soft">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-card text-brand-600">
          <Lock size={16} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <span>
          입력값은 서버로 보내지 않고 이 브라우저(localStorage)에만 저장돼요. 공용 PC에서는 사용 후 초기화해 주세요. 데모 단계에서는 실제
          사업장 정보 대신 가상 데이터 사용을 권장해요.
        </span>
      </p>
    </div>
  )
}
