'use client'

import { ArrowLeft, CheckCircle2, Lock, LogIn, UserPlus, XCircle } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useState, type FormEvent, type ReactNode } from 'react'
import { PageHero } from '@/components/shared/PageHero'
import { Reveal, RevealGroup } from '@/components/shared/motion'
import { LOGIN_ID_MAX, LOGIN_ID_RULE_TEXT, validateLoginId, type AccountData, type AuthUser } from '@/lib/auth'
import { ROUTES } from '@/lib/shared/routes'
import { applyAccountData } from './accountStorage'
import { setAuthUser, useAuthSession } from './authSession'

type Mode = 'choose' | 'signup' | 'login'

const HERO: Record<Mode, { title: string; lead: string }> = {
  choose: {
    title: '내 폐업 계획을 계정에 저장해요',
    lead: '아이디로 로그인하면 입력한 정보가 계정에 저장돼, 다른 기기에서도 이어서 볼 수 있어요',
  },
  signup: { title: '아이디 만들기', lead: '처음이라면 아이디를 만들고 상황 진단부터 시작해요' },
  login: { title: '아이디로 로그인', lead: '만들어 둔 아이디로 로그인하면 대시보드로 이동해요' },
}

/**
 * 로그인 화면 (/login, 2026-12-05). 홈의 '내 폐업 계획 시작하기'가 여기로 온다.
 * - 처음: 회원가입 / 로그인 카드 두 개 (재무 첫 화면과 같은 카드 모양)
 * - 회원가입: 아이디를 입력하면 규칙과 중복을 바로 확인해 '사용 가능' / '이 아이디는 사용할 수 없어요'를 보여 주고,
 *   만들면 이 브라우저의 정보를 비우고 상황 진단(로드맵)으로 간다
 * - 로그인: 아이디만 입력 (비밀번호 없음, 체험용) → 계정에 저장된 정보를 내려받고 대시보드로 간다
 */
export function LoginPage() {
  const [mode, setMode] = useState<Mode>('choose')
  const auth = useAuthSession()
  const unavailable = auth.status === 'ready' && !auth.available

  return (
    <main className="min-h-screen bg-surface">
      <PageHero
        eyebrow="로그인"
        title={HERO[mode].title}
        lead={HERO[mode].lead}
        actions={
          <Link href={ROUTES.home} className="hero-button hero-button--ghost">
            <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
            처음 화면으로
          </Link>
        }
      />
      <div className="mx-auto max-w-[1000px] px-6 py-8 md:py-10">
        {unavailable ? (
          <Unavailable />
        ) : (
          // 단계가 바뀔 때마다 새로 그려 아래에서 떠오르며 나타난다
          <div key={mode}>
            {mode === 'choose' && <Choose onChoose={setMode} />}
            {mode === 'signup' && <SignupForm onBack={() => setMode('choose')} onLogin={() => setMode('login')} />}
            {mode === 'login' && <LoginForm onBack={() => setMode('choose')} onSignup={() => setMode('signup')} />}
          </div>
        )}
        <Reveal delay={120}>
          <p className="mt-6 flex items-center gap-3 rounded-[var(--radius-box)] bg-raised px-6 py-4 text-sm leading-relaxed text-ink-soft">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-card text-brand-600">
              <Lock size={16} strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span>
              체험용 로그인이에요. 비밀번호 없이 아이디만으로 로그인하므로, 아이디를 아는 사람은 내 정보를 볼 수 있어요. 실제 사업장 정보 대신
              가상 데이터 사용을 권장해요.
            </span>
          </p>
        </Reveal>
      </div>
    </main>
  )
}

/* ───────── 처음: 회원가입 / 로그인 ───────── */

function Choose({ onChoose }: { onChoose: (mode: Mode) => void }) {
  return (
    <>
      <h2 className="sr-only">시작 방법 고르기</h2>
      <RevealGroup className="grid gap-6 md:grid-cols-2">
        <ChoiceCard
          icon={<UserPlus size={22} strokeWidth={1.75} aria-hidden="true" />}
          title="처음이에요"
          text="아이디를 만들고 상황 진단부터 시작해요"
        >
          <button
            type="button"
            onClick={() => onChoose('signup')}
            className="app-focus self-start rounded-full bg-brand-600 px-6 py-3 text-sm text-button text-white transition-colors hover:bg-brand-700"
          >
            회원가입
          </button>
        </ChoiceCard>
        <ChoiceCard
          icon={<LogIn size={22} strokeWidth={1.75} aria-hidden="true" />}
          title="아이디가 있어요"
          text="저장해 둔 정보를 불러와 대시보드에서 이어서 해요"
        >
          <button
            type="button"
            onClick={() => onChoose('login')}
            className="app-focus self-start rounded-full border border-line-strong bg-card px-6 py-3 text-sm text-button text-ink transition-colors hover:border-brand-600 hover:text-brand-600"
          >
            로그인
          </button>
        </ChoiceCard>
      </RevealGroup>
    </>
  )
}

function ChoiceCard({ icon, title, text, children }: { icon: ReactNode; title: string; text: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-6 rounded-[var(--radius-panel)] border border-line bg-card p-8">
      <span className="flex size-12 items-center justify-center rounded-[var(--radius-box)] bg-raised text-brand-600">{icon}</span>
      <div className="flex-1">
        <h3 className="text-card-title text-ink">{title}</h3>
        <p className="mt-1 text-[15px] text-ink-soft">{text}</p>
      </div>
      {children}
    </section>
  )
}

/* ───────── 회원가입 ───────── */

type IdStatus =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'available'; message: string }
  | { kind: 'unavailable'; message: string }
  | { kind: 'error'; message: string }

/** 입력을 멈추고 이만큼 지나면 서버에 중복을 묻는다 (ms) */
const CHECK_DELAY = 350

function SignupForm({ onBack, onLogin }: { onBack: () => void; onLogin: () => void }) {
  const router = useRouter()
  const [value, setValue] = useState('')
  const [remote, setRemote] = useState<{ value: string; status: IdStatus } | null>(null)
  const [submitError, setSubmitError] = useState('')
  const [busy, setBusy] = useState(false)

  // 형식은 입력하는 즉시 확인하고, 형식이 맞으면 잠시 뒤 서버에 중복을 묻는다
  const local = value.trim() ? validateLoginId(value) : null
  const localError = local && !local.ok ? local.message : null
  useEffect(() => {
    if (!local?.ok) return
    const controller = new AbortController()
    const target = value
    const timer = window.setTimeout(() => {
      fetch(`/api/auth/check-id?id=${encodeURIComponent(target)}`, { signal: controller.signal, cache: 'no-store' })
        .then(async (response) => {
          const body = (await response.json()) as { available?: boolean; message?: string; error?: string }
          if (!response.ok) throw new Error(body.error)
          setRemote({
            value: target,
            status: body.available
              ? { kind: 'available', message: body.message ?? '사용 가능' }
              : { kind: 'unavailable', message: body.message ?? '이 아이디는 사용할 수 없어요' },
          })
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return
          setRemote({
            value: target,
            status: { kind: 'error', message: error instanceof Error && error.message ? error.message : '아이디를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.' },
          })
        })
    }, CHECK_DELAY)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
    // 형식 검사 결과는 value로 정해진다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  const status: IdStatus = !local
    ? { kind: 'idle' }
    : localError
      ? { kind: 'unavailable', message: localError }
      : remote?.value === value
        ? remote.status
        : { kind: 'checking' }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (status.kind !== 'available' || busy) return
    setBusy(true)
    setSubmitError('')
    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ loginId: value }),
      })
      const body = (await response.json()) as { user?: AuthUser; error?: string }
      if (!response.ok || !body.user) throw new Error(body.error ?? '아이디를 만들지 못했어요. 잠시 후 다시 시도해 주세요.')
      // 새 계정은 빈 상태로 시작한다: 이 브라우저에 있던 정보는 비우고 상황 진단으로
      applyAccountData(body.user.id, {})
      setAuthUser(body.user)
      router.push(ROUTES.roadmap)
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : '아이디를 만들지 못했어요. 잠시 후 다시 시도해 주세요.')
      setBusy(false)
    }
  }

  return (
    <FormCard
      title="아이디 만들기"
      onSubmit={submit}
      value={value}
      onChange={(next) => {
        setValue(next)
        setSubmitError('')
      }}
      hint={LOGIN_ID_RULE_TEXT}
      status={status}
      error={submitError}
      submitLabel={busy ? '만드는 중…' : '아이디 만들기'}
      submitDisabled={status.kind !== 'available' || busy}
      onBack={onBack}
      footer={
        <>
          이미 아이디가 있나요?{' '}
          <button type="button" onClick={onLogin} className="app-focus rounded font-semibold text-brand-700 underline underline-offset-2">
            로그인
          </button>
        </>
      }
    />
  )
}

/* ───────── 로그인 ───────── */

function LoginForm({ onBack, onSignup }: { onBack: () => void; onSignup: () => void }) {
  const router = useRouter()
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    if (!value.trim()) {
      setError('아이디를 입력해 주세요.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ loginId: value }),
      })
      const body = (await response.json()) as { user?: AuthUser; data?: AccountData; error?: string }
      if (!response.ok || !body.user) throw new Error(body.error ?? '로그인하지 못했어요. 잠시 후 다시 시도해 주세요.')
      // 계정에 저장된 정보로 이 브라우저를 맞춘 뒤 대시보드로
      applyAccountData(body.user.id, body.data ?? {})
      setAuthUser(body.user)
      router.push(ROUTES.dashboard)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '로그인하지 못했어요. 잠시 후 다시 시도해 주세요.')
      setBusy(false)
    }
  }

  return (
    <FormCard
      title="아이디로 로그인"
      onSubmit={submit}
      value={value}
      onChange={(next) => {
        setValue(next)
        setError('')
      }}
      status={{ kind: 'idle' }}
      error={error}
      submitLabel={busy ? '로그인 중…' : '로그인'}
      submitDisabled={busy}
      onBack={onBack}
      footer={
        <>
          처음이신가요?{' '}
          <button type="button" onClick={onSignup} className="app-focus rounded font-semibold text-brand-700 underline underline-offset-2">
            회원가입
          </button>
        </>
      }
    />
  )
}

/* ───────── 입력 카드 (회원가입·로그인 공통) ───────── */

interface FormCardProps {
  title: string
  value: string
  onChange: (value: string) => void
  onSubmit: (event: FormEvent) => void
  hint?: string
  status: IdStatus
  error: string
  submitLabel: string
  submitDisabled: boolean
  onBack: () => void
  footer: ReactNode
}

function FormCard({ title, value, onChange, onSubmit, hint, status, error, submitLabel, submitDisabled, onBack, footer }: FormCardProps) {
  const inputId = useId()
  const hintId = useId()
  const statusId = useId()
  const invalid = status.kind === 'unavailable' || status.kind === 'error' || error !== ''
  return (
    <RevealGroup>
      <form
        onSubmit={onSubmit}
        noValidate
        className="mx-auto flex max-w-[560px] flex-col gap-6 rounded-[var(--radius-panel)] border border-line bg-card p-8"
      >
        <h2 className="text-card-title text-ink">{title}</h2>
        <div className="flex flex-col gap-2">
          <label htmlFor={inputId} className="text-[18px] font-semibold text-ink">
            아이디
          </label>
          {hint && (
            <p id={hintId} className="text-[15px] text-ink-soft">
              {hint}
            </p>
          )}
          <input
            id={inputId}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            inputMode="text"
            maxLength={LOGIN_ID_MAX + 10}
            placeholder="예: cafe2026"
            aria-invalid={invalid}
            aria-describedby={[hint ? hintId : '', statusId].filter(Boolean).join(' ')}
            className="app-focus min-h-[52px] w-full rounded-[10px] border-2 border-line bg-card px-3.5 text-[18px] text-ink aria-[invalid=true]:border-danger"
          />
          <div id={statusId} aria-live="polite" className="min-h-[22px]">
            <StatusLine status={status} error={error} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={submitDisabled}
            className="app-focus rounded-full bg-brand-600 px-6 py-3 text-sm text-button text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-line-strong"
          >
            {submitLabel}
          </button>
          <button
            type="button"
            onClick={onBack}
            className="app-focus rounded-full border border-line-strong bg-card px-6 py-3 text-sm text-button text-ink transition-colors hover:border-brand-600 hover:text-brand-600"
          >
            뒤로
          </button>
        </div>
        <p className="text-sm text-ink-soft">{footer}</p>
      </form>
    </RevealGroup>
  )
}

function StatusLine({ status, error }: { status: IdStatus; error: string }) {
  if (error)
    return (
      <p role="alert" className="flex items-center gap-1.5 text-[15px] font-semibold text-danger">
        <XCircle size={16} strokeWidth={2} aria-hidden="true" />
        {error}
      </p>
    )
  switch (status.kind) {
    case 'checking':
      return <p className="text-[15px] text-ink-soft">확인하는 중…</p>
    case 'available':
      return (
        <p className="motion-pop flex items-center gap-1.5 text-[15px] font-semibold text-brand-700">
          <CheckCircle2 size={16} strokeWidth={2} aria-hidden="true" />
          {status.message}
        </p>
      )
    case 'unavailable':
    case 'error':
      return (
        <p className="flex items-center gap-1.5 text-[15px] font-semibold text-danger">
          <XCircle size={16} strokeWidth={2} aria-hidden="true" />
          {status.message}
        </p>
      )
    default:
      return null
  }
}

/* ───────── DB가 없을 때 ───────── */

function Unavailable() {
  return (
    <RevealGroup>
      <section className="flex flex-col gap-4 rounded-[var(--radius-panel)] border border-line bg-card p-8">
        <h2 className="text-card-title text-ink">지금은 로그인을 쓸 수 없어요</h2>
        <p className="text-[15px] text-ink-soft">
          서버에 계정 저장소(DB)가 연결되어 있지 않아요. 로그인 없이 둘러보면 입력한 정보는 이 브라우저에만 저장돼요.
        </p>
        <Link
          href={ROUTES.dashboard}
          className="app-focus self-start rounded-full bg-brand-600 px-6 py-3 text-sm text-button text-white transition-colors hover:bg-brand-700"
        >
          로그인 없이 둘러보기
        </Link>
      </section>
    </RevealGroup>
  )
}
