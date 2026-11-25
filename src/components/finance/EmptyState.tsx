import { ArrowRight, FlaskConical, ShieldCheck } from 'lucide-react'

export function EmptyState({ onStart }: { onStart: (mode: 'blank' | 'demo') => void }) {
  return (
    <div className="mx-auto max-w-2xl py-6 sm:py-12">
      <div>
        <h2 className="text-2xl font-semibold text-ink sm:text-3xl">
          지금 폐업하면
          <br className="sm:hidden" /> 실제로 얼마가 남을까요?
        </h2>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-soft">
          회수할 자금과 갚아야 할 돈, 폐업 비용과 세금 신고 일정을 한 화면에서 정리해 드립니다.
        </p>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onStart('blank')}
          className="group rounded-[var(--radius-card)] border border-brand-600 bg-brand-600 p-5 text-left text-white transition-colors hover:bg-brand-700"
        >
          <p className="flex items-center justify-between text-base font-semibold">
            내 정보 입력하기 <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" />
          </p>
          <p className="mt-1.5 text-[13px] text-white/80">빈 양식에서 시작</p>
        </button>
        <button
          type="button"
          onClick={() => onStart('demo')}
          className="group rounded-[var(--radius-card)] border border-line bg-card p-5 text-left transition-colors hover:border-brand-200"
        >
          <p className="flex items-center justify-between text-base font-semibold text-ink">
            <span className="flex items-center gap-2">
              <FlaskConical size={18} strokeWidth={1.5} className="text-ink-soft" /> 데모 데이터로 체험
            </span>
            <ArrowRight size={18} className="text-ink-muted transition-transform group-hover:translate-x-0.5" />
          </p>
          <p className="mt-1.5 text-[13px] text-ink-muted">가상의 카페 폐업 사례 불러오기</p>
        </button>
      </div>

      <p className="mt-6 flex gap-2 rounded-xl border border-line bg-card p-4 text-xs leading-relaxed text-ink-soft">
        <ShieldCheck size={16} strokeWidth={1.5} className="mt-0.5 shrink-0 text-ink-muted" />
        <span>
          입력한 정보는 서버로 전송되지 않고 <strong>이 브라우저(localStorage)에만 저장</strong>됩니다. 공용 PC에서는 사용 후 데이터를
          초기화하세요. 데모 단계에서는 실제 사업장 정보 대신 가상 데이터 사용을 권장합니다.
        </span>
      </p>
    </div>
  )
}
