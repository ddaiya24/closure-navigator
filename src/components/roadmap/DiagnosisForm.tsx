import { useEffect, useRef, useState, type ReactNode } from 'react'
import { todayString } from '@/lib/shared/deadline'
import {
  AFTER_PLAN_LABELS,
  ANSWER_LABELS,
  BUSINESS_LOAN_LABELS,
  BUSINESS_TYPE_LABELS,
  CLOSURE_STATUS_LABELS,
  CONTRACT_LABELS,
  EMPLOYEE_LABELS,
  INDUSTRIES,
  INDUSTRY_LABELS,
  LEASE_LABELS,
  SIDO_NAMES,
  STORE_TYPE_LABELS,
  TAX_TYPE_LABELS,
  TAX_TYPE_UNKNOWN_LABEL,
  DEFAULT_LEASE_NOTICE_MONTHS,
  saveDiagnosis,
  type ContractKind,
  type Diagnosis,
} from '@/lib/shared/diagnosis'
import {
  FORM_STEPS,
  MAX_LEASE_NOTICE_MONTHS,
  firstInvalidStep,
  getVisibility,
  pyeongToM2,
  temporaryClosureDate,
  toDiagnosis,
  toFormValues,
  validateAll,
  validateStep,
  type DiagnosisFormValues,
  type FormErrors,
  type FormField,
} from '@/lib/roadmap/logic/diagnosisFormModel'
import './styles/diagnosisForm.css'

/*
 * 상황 진단 입력 폼.
 * 진단 화면을 맡을 사람이 정해지면 옮기기 쉽도록 로드맵 로직·스타일에 의존하지 않는다.
 * (의존: src/lib/shared/diagnosis, src/lib/shared/deadline, src/lib/roadmap/logic/diagnosisFormModel, ./styles/diagnosisForm.css)
 * 저장은 공용 saveDiagnosis로만 한다. 사업자등록번호로 과세 유형을 불러오는 국세청 API는 아직 넣지 않았다.
 */

interface DiagnosisFormProps {
  /** 저장된 진단 정보 (있으면 미리 채워 수정) */
  initial: Diagnosis | null
  /** 저장이 끝났을 때 */
  onSaved: (diagnosis: Diagnosis) => void
  /** 수정 취소 (없으면 취소 버튼을 숨긴다) */
  onCancel?: () => void
}

const options = <K extends string>(labels: Record<K, string>) =>
  (Object.keys(labels) as K[]).map((value) => ({ value, label: labels[value] }))

const TAX_OPTIONS = [...options(TAX_TYPE_LABELS), { value: 'unknown' as const, label: TAX_TYPE_UNKNOWN_LABEL }]
const LEASE_OPTIONS = [
  { value: 'leased' as const, label: LEASE_LABELS.leased },
  { value: 'owned' as const, label: LEASE_LABELS.owned },
]
const EMPLOYEE_OPTIONS = [
  { value: 'yes' as const, label: EMPLOYEE_LABELS.yes },
  { value: 'no' as const, label: EMPLOYEE_LABELS.no },
]

function formatDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  return `${y}년 ${m}월 ${d}일`
}

export function DiagnosisForm({ initial, onSaved, onCancel }: DiagnosisFormProps) {
  const [values, setValues] = useState<DiagnosisFormValues>(() => toFormValues(initial))
  const [step, setStep] = useState(0)
  const [errors, setErrors] = useState<FormErrors>({})
  const [focusRequest, setFocusRequest] = useState(0)
  const rootRef = useRef<HTMLFormElement>(null)
  const visible = getVisibility(values)
  const isLast = step === FORM_STEPS.length - 1

  // 단계가 바뀌면 폼 맨 위로 (처음 열 때는 페이지 제목이 보이도록 그대로 둔다), 오류가 있으면 첫 오류 칸으로 포커스
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    rootRef.current?.scrollIntoView({ block: 'start' })
  }, [step])
  useEffect(() => {
    if (focusRequest === 0) return
    rootRef.current
      ?.querySelector<HTMLElement>('input[aria-invalid="true"], select[aria-invalid="true"]')
      ?.focus()
  }, [focusRequest])

  const set = <F extends FormField>(field: F, value: DiagnosisFormValues[F]) => {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const showErrors = (found: FormErrors) => {
    setErrors(found)
    setFocusRequest((n) => n + 1)
  }

  const goNext = () => {
    const found = validateStep(values, step)
    if (Object.keys(found).length > 0) return showErrors(found)
    setErrors({})
    setStep(step + 1)
  }

  const save = () => {
    const found = validateAll(values)
    if (Object.keys(found).length > 0) {
      setStep(firstInvalidStep(values))
      return showErrors(found)
    }
    const diagnosis = toDiagnosis(values, initial, todayString())
    saveDiagnosis(diagnosis)
    onSaved(diagnosis)
  }

  const toggleContract = (kind: ContractKind) =>
    set(
      'contractsToClose',
      values.contractsToClose.includes(kind)
        ? values.contractsToClose.filter((k) => k !== kind)
        : [...values.contractsToClose, kind],
    )

  const areaNumber = Number(values.area)

  return (
    <form
      ref={rootRef}
      className="rm-df"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        if (isLast) save()
        else goNext()
      }}
    >
      <header className="rm-df__head">
        <h2 className="rm-df__title">{initial ? '진단 정보 수정' : '먼저 상황 진단을 해 주세요'}</h2>
        <p className="rm-df__lead">
          알려 주신 내용으로 해야 할 일과 마감일을 정리해요. <strong>*</strong> 표시만 꼭 입력하면 되고, 나머지는 나중에
          채워도 돼요.
        </p>
        <ol className="rm-df__steps" aria-label="진단 단계">
          {FORM_STEPS.map((s, index) => (
            <li
              key={s.id}
              className={`rm-df__step ${index === step ? 'rm-df__step--current' : ''} ${index < step ? 'rm-df__step--done' : ''}`}
              aria-current={index === step ? 'step' : undefined}
            >
              <span className="rm-df__step-num">{index + 1}</span>
              <span className="rm-df__step-title">{s.title}</span>
            </li>
          ))}
        </ol>
        <p className="rm-df__progress-text">
          {step + 1} / {FORM_STEPS.length} · {FORM_STEPS[step].title}
        </p>
      </header>

      <div className="rm-df__body">
        {step === 0 && (
          <>
            <TextField id="businessName" label="상호명" value={values.businessName} onChange={(v) => set('businessName', v)} />

            <Field id="industry" label="업종" required error={errors.industry}>
              <select
                id="rm-df-industry"
                className="rm-df__input"
                value={values.industry}
                onChange={(e) => set('industry', e.target.value as DiagnosisFormValues['industry'])}
                aria-invalid={!!errors.industry}
                aria-describedby={errors.industry ? 'rm-df-industry-error' : undefined}
              >
                <option value="">선택해 주세요</option>
                {INDUSTRIES.map((industry) => (
                  <option key={industry} value={industry}>
                    {INDUSTRY_LABELS[industry]}
                  </option>
                ))}
              </select>
            </Field>

            <Choice
              id="businessType"
              label="사업자 유형"
              required
              error={errors.businessType}
              options={options(BUSINESS_TYPE_LABELS)}
              value={values.businessType}
              onChange={(v) => set('businessType', v)}
            />

            <Choice
              id="taxType"
              label="과세 유형"
              hint="사업자등록증에서 확인할 수 있어요. 모르면 '모름'을 골라 주세요."
              options={TAX_OPTIONS}
              value={values.taxType}
              onChange={(v) => set('taxType', v)}
            />

            <Field id="sido" label="사업장 소재지">
              <div className="rm-df__row">
                <select
                  id="rm-df-sido"
                  className="rm-df__input"
                  value={values.sido}
                  onChange={(e) => set('sido', e.target.value)}
                  aria-label="시·도"
                >
                  <option value="">시·도</option>
                  {SIDO_NAMES.map((sido) => (
                    <option key={sido} value={sido}>
                      {sido}
                    </option>
                  ))}
                </select>
                <input
                  id="rm-df-sigungu"
                  className="rm-df__input"
                  value={values.sigungu}
                  onChange={(e) => set('sigungu', e.target.value)}
                  placeholder="시·군·구 (예: 마포구)"
                  aria-label="시·군·구"
                />
              </div>
            </Field>

            <Field id="openingDate" label="개업일">
              <input
                id="rm-df-openingDate"
                className="rm-df__input"
                type="date"
                value={values.openingDate}
                onChange={(e) => set('openingDate', e.target.value)}
              />
            </Field>

            <Choice
              id="storeType"
              label="사업장 형태"
              options={options(STORE_TYPE_LABELS)}
              value={values.storeType}
              onChange={(v) => set('storeType', v)}
            />

            <Choice
              id="closureStatus"
              label="현재 상태"
              required
              error={errors.closureStatus}
              options={options(CLOSURE_STATUS_LABELS)}
              value={values.closureStatus}
              onChange={(v) => set('closureStatus', v)}
            />

            <Field id="closureDate" label="폐업 예정일" required error={errors.closureDate}>
              <input
                id="rm-df-closureDate"
                className="rm-df__input"
                type="date"
                value={values.closureDate}
                disabled={values.closureDateUndecided}
                onChange={(e) => set('closureDate', e.target.value)}
                aria-invalid={!!errors.closureDate}
                aria-describedby={errors.closureDate ? 'rm-df-closureDate-error' : undefined}
              />
              <label className="rm-df__check">
                <input
                  id="rm-df-closureDateUndecided"
                  type="checkbox"
                  checked={values.closureDateUndecided}
                  onChange={(e) => set('closureDateUndecided', e.target.checked)}
                />
                아직 미정
              </label>
              {values.closureDateUndecided && (
                <p className="rm-df__notice" role="status">
                  임시로 오늘부터 3개월 뒤인 {formatDate(initial?.closureDateUndecided ? initial.closureDate : temporaryClosureDate(todayString()))}을
                  폐업 예정일로 두고 마감일을 계산해요. 날짜가 정해지면 진단 정보를 수정해 주세요.
                </p>
              )}
            </Field>
          </>
        )}

        {step === 1 && (
          <>
            {visible.showLease && (
              <Choice
                id="lease"
                label="임대 여부"
                required
                error={errors.lease}
                options={LEASE_OPTIONS}
                value={values.lease}
                onChange={(v) => set('lease', v)}
              />
            )}

            {visible.showLeaseDetails && (
              <>
                <Field id="leaseEndDate" label="임대차 계약 만료일">
                  <input
                    id="rm-df-leaseEndDate"
                    className="rm-df__input"
                    type="date"
                    value={values.leaseEndDate}
                    onChange={(e) => set('leaseEndDate', e.target.value)}
                  />
                </Field>
                <Field
                  id="leaseNoticeMonths"
                  label="계약서상 해지 통보 기간"
                  hint={`만료 몇 개월 전까지 건물주에게 알려야 하는지 계약서에서 확인해 주세요. 모르면 비워 두세요. ${DEFAULT_LEASE_NOTICE_MONTHS}개월로 계산해요.`}
                  error={errors.leaseNoticeMonths}
                >
                  <div className="rm-df__row rm-df__row--inline">
                    <input
                      id="rm-df-leaseNoticeMonths"
                      className="rm-df__input rm-df__input--number"
                      type="number"
                      inputMode="numeric"
                      min="1"
                      max={MAX_LEASE_NOTICE_MONTHS}
                      step="1"
                      value={values.leaseNoticeMonths}
                      onChange={(e) => set('leaseNoticeMonths', e.target.value)}
                      aria-invalid={!!errors.leaseNoticeMonths}
                      aria-describedby={errors.leaseNoticeMonths ? 'rm-df-leaseNoticeMonths-error' : undefined}
                    />
                    <span>개월 전</span>
                  </div>
                </Field>
                <Field id="area" label="매장 전용면적" error={errors.area}>
                  <div className="rm-df__row">
                    <input
                      id="rm-df-area"
                      className="rm-df__input rm-df__input--number"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      value={values.area}
                      onChange={(e) => set('area', e.target.value)}
                      aria-invalid={!!errors.area}
                      aria-describedby={errors.area ? 'rm-df-area-error' : undefined}
                    />
                    <select
                      id="rm-df-areaUnit"
                      className="rm-df__input rm-df__input--unit"
                      value={values.areaUnit}
                      onChange={(e) => set('areaUnit', e.target.value as DiagnosisFormValues['areaUnit'])}
                      aria-label="면적 단위"
                    >
                      <option value="m2">㎡</option>
                      <option value="pyeong">평</option>
                    </select>
                  </div>
                  {values.areaUnit === 'pyeong' && areaNumber > 0 && (
                    <p className="rm-df__hint">= {pyeongToM2(areaNumber)}㎡로 저장돼요</p>
                  )}
                </Field>
              </>
            )}

            <Choice
              id="employees"
              label="직원 유무"
              required
              error={errors.employees}
              options={EMPLOYEE_OPTIONS}
              value={values.employees}
              onChange={(v) => set('employees', v)}
            />

            {visible.showEmployeeCount && (
              <Field id="employeeCount" label="직원 수" error={errors.employeeCount}>
                <div className="rm-df__row rm-df__row--inline">
                  <input
                    id="rm-df-employeeCount"
                    className="rm-df__input rm-df__input--number"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    step="1"
                    value={values.employeeCount}
                    onChange={(e) => set('employeeCount', e.target.value)}
                    aria-invalid={!!errors.employeeCount}
                    aria-describedby={errors.employeeCount ? 'rm-df-employeeCount-error' : undefined}
                  />
                  <span>명</span>
                </div>
              </Field>
            )}

            <Choice
              id="businessLoan"
              label="사업용 대출"
              hint="금액은 재무·세금 시뮬레이터에서 따로 입력해요."
              options={options(BUSINESS_LOAN_LABELS)}
              value={values.businessLoan}
              onChange={(v) => set('businessLoan', v)}
            />

            <fieldset className="rm-df__field">
              <legend className="rm-df__label">정리할 계약 (여러 개 선택)</legend>
              <div className="rm-df__chips">
                {options(CONTRACT_LABELS).map(({ value, label }) => (
                  <label key={value} className="rm-df__chip">
                    <input
                      type="checkbox"
                      checked={values.contractsToClose.includes(value)}
                      onChange={() => toggleContract(value)}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        )}

        {step === 2 && (
          <>
            <Choice
              id="yellowUmbrella"
              label="노란우산공제 가입"
              hint="잘 모르겠으면 '모름'을 골라 주세요. 나중에 확인할 항목으로 표시해 드려요."
              options={options(ANSWER_LABELS)}
              value={values.yellowUmbrella}
              onChange={(v) => set('yellowUmbrella', v)}
            />
            <Choice
              id="selfEmployedInsurance"
              label="자영업자 고용보험 가입"
              options={options(ANSWER_LABELS)}
              value={values.selfEmployedInsurance}
              onChange={(v) => set('selfEmployedInsurance', v)}
            />
            {visible.showInsuranceMonths && (
              <Field id="insuranceMonths" label="고용보험 가입 기간" error={errors.insuranceMonths}>
                <div className="rm-df__row rm-df__row--inline">
                  <input
                    id="rm-df-insuranceMonths"
                    className="rm-df__input rm-df__input--number"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    step="1"
                    value={values.insuranceMonths}
                    onChange={(e) => set('insuranceMonths', e.target.value)}
                    aria-invalid={!!errors.insuranceMonths}
                    aria-describedby={errors.insuranceMonths ? 'rm-df-insuranceMonths-error' : undefined}
                  />
                  <span>개월</span>
                </div>
              </Field>
            )}
            <Choice
              id="industrialAccidentInsurance"
              label="중소기업 사업주 산재보험 가입"
              hint="사업주 본인이 근로복지공단에 따로 가입하는 산재보험이에요. 직원 산재보험과는 달라요."
              options={options(ANSWER_LABELS)}
              value={values.industrialAccidentInsurance}
              onChange={(v) => set('industrialAccidentInsurance', v)}
            />
          </>
        )}

        {step === 3 && (
          <Choice
            id="afterPlan"
            label="폐업 이후 계획"
            hint="고르지 않으면 '미정'으로 저장돼요."
            options={options(AFTER_PLAN_LABELS)}
            value={values.afterPlan}
            onChange={(v) => set('afterPlan', v)}
          />
        )}
      </div>

      <footer className="rm-df__actions">
        {onCancel && (
          <button type="button" className="rm-df__button rm-df__button--ghost" onClick={onCancel}>
            취소
          </button>
        )}
        <span className="rm-df__spacer" />
        {step > 0 && (
          <button type="button" className="rm-df__button rm-df__button--secondary" onClick={() => setStep(step - 1)}>
            이전
          </button>
        )}
        <button type="submit" className="rm-df__button rm-df__button--primary">
          {isLast ? '저장' : '다음'}
        </button>
      </footer>
    </form>
  )
}

/* ───────── 입력 칸 묶음 ───────── */

interface FieldProps {
  id: string
  label: string
  required?: boolean
  hint?: string
  error?: string
  children: ReactNode
}

function Field({ id, label, required, hint, error, children }: FieldProps) {
  return (
    <div className="rm-df__field">
      <label className="rm-df__label" htmlFor={`rm-df-${id}`}>
        {label}
        {required && <RequiredMark />}
      </label>
      {hint && <p className="rm-df__hint">{hint}</p>}
      {children}
      {error && (
        <p id={`rm-df-${id}-error`} className="rm-df__error">
          {error}
        </p>
      )}
    </div>
  )
}

function TextField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <Field id={id} label={label}>
      <input id={`rm-df-${id}`} className="rm-df__input" value={value} onChange={(e) => onChange(e.target.value)} />
    </Field>
  )
}

interface ChoiceProps<V extends string> {
  id: string
  label: string
  required?: boolean
  hint?: string
  error?: string
  options: readonly { value: V; label: string }[]
  value: V | ''
  onChange: (value: V) => void
}

/** 하나만 고르는 선택지 (라디오 버튼) */
function Choice<V extends string>({ id, label, required, hint, error, options, value, onChange }: ChoiceProps<V>) {
  return (
    <fieldset
      className="rm-df__field"
      aria-describedby={error ? `rm-df-${id}-error` : undefined}
      aria-invalid={error ? true : undefined}
    >
      <legend className="rm-df__label">
        {label}
        {required && <RequiredMark />}
      </legend>
      {hint && <p className="rm-df__hint">{hint}</p>}
      <div className="rm-df__choices">
        {options.map((option, index) => (
          <label key={option.value} className="rm-df__choice">
            <input
              id={index === 0 ? `rm-df-${id}` : undefined}
              type="radio"
              name={`rm-df-${id}`}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              aria-invalid={index === 0 && error ? true : undefined}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
      {error && (
        <p id={`rm-df-${id}-error`} className="rm-df__error">
          {error}
        </p>
      )}
    </fieldset>
  )
}

function RequiredMark() {
  return (
    <span className="rm-df__required" aria-label="필수">
      {' '}
      *
    </span>
  )
}
