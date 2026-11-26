'use client'

import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { SIDO_NAMES } from '@/lib/shared/diagnosis'
import { ROUTES } from '@/lib/shared/routes'
import type { SupportClosureStatus, SupportExtraInfo } from '@/lib/support/data/types'
import type { ExtraQuestionPlan } from '@/lib/support/logic/extraQuestions'
import { CLOSURE_STATUS_TEXT, FIELD_META } from '@/lib/support/logic/fieldMeta'

interface ExtraQuestionsProps {
  plan: ExtraQuestionPlan
  extraInfo: SupportExtraInfo
  onChange: (patch: Partial<SupportExtraInfo>) => void
}

/** 입력 문자열 → 0 이상의 숫자 (비었거나 잘못되면 undefined) */
function toNumber(text: string): number | undefined {
  const n = Number(text.replace(/,/g, '').trim())
  return text.trim() !== '' && Number.isFinite(n) && n >= 0 ? n : undefined
}

/**
 * 추가 질문. 'check' 판정을 줄이는 데 필요한 것만 보여 주고, 답하면 바로 다시 계산된다.
 * 글자를 입력하는 칸은 입력을 마쳤을 때(포커스가 빠질 때) 저장한다 (입력 중 공백이 잘리지 않게).
 */
export function ExtraQuestions({ plan, extraInfo, onChange }: ExtraQuestionsProps) {
  if (plan.extraFields.length === 0 && plan.diagnosisFields.length === 0) return null

  return (
    <section className="sp-card sp-questions" aria-labelledby="sp-questions-title">
      <div>
        <h2 id="sp-questions-title" className="sp-card__title">
          조금만 더 알려 주세요
        </h2>
        <p className="sp-muted">답하면 &lsquo;확인 필요&rsquo;인 지원을 바로 다시 판정해요. 모르면 비워 두세요.</p>
      </div>

      {plan.extraFields.map((field) => {
        switch (field) {
          case 'region':
            return <RegionQuestion key={field} extraInfo={extraInfo} onChange={onChange} />
          case 'closureStatus':
            return <ClosureStatusQuestion key={field} value={extraInfo.closureStatus} onChange={onChange} />
          case 'storeAreaPyeong':
            return (
              <NumberQuestion
                key={field}
                id="storeAreaPyeong"
                label={FIELD_META.storeAreaPyeong.name}
                unit="평"
                value={extraInfo.storeAreaPyeong}
                onCommit={(storeAreaPyeong) => onChange({ storeAreaPyeong })}
              />
            )
          case 'annualSales':
            return (
              <NumberQuestion
                key={field}
                id="annualSales"
                label={`${FIELD_META.annualSales.name} (지난해 기준)`}
                unit="만 원"
                value={extraInfo.annualSales === undefined ? undefined : extraInfo.annualSales / 10_000}
                onCommit={(manwon) => onChange({ annualSales: manwon === undefined ? undefined : Math.round(manwon * 10_000) })}
              />
            )
        }
      })}

      {plan.diagnosisFields.length > 0 && (
        <div className="sp-questions__diagnosis">
          <p className="sp-muted">
            진단 정보에서 답하면 더 정확해져요: {plan.diagnosisFields.map((f) => FIELD_META[f].askName).join(', ')}
          </p>
          <Link className="sp-link" href={ROUTES.roadmap}>
            진단 정보 수정하러 가기
            <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" style={{ display: 'inline-block', verticalAlign: '-3px', marginLeft: 4 }} />
          </Link>
        </div>
      )}
    </section>
  )
}

function RegionQuestion({ extraInfo, onChange }: Pick<ExtraQuestionsProps, 'extraInfo' | 'onChange'>) {
  const [sigungu, setSigungu] = useState(extraInfo.region?.sigungu ?? '')
  const sido = extraInfo.region?.sido ?? ''
  const save = (next: { sido?: string; sigungu?: string }) =>
    onChange({ region: next.sido || next.sigungu ? next : undefined })

  return (
    <fieldset className="sp-field">
      <legend className="sp-field__label">{FIELD_META.region.name}</legend>
      <div className="sp-field__row">
        <select
          id="sp-q-sido"
          className="sp-input"
          aria-label="시·도"
          value={sido}
          onChange={(e) => save({ sido: e.target.value || undefined, sigungu: sigungu.trim() || undefined })}
        >
          <option value="">시·도 선택</option>
          {SIDO_NAMES.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <input
          id="sp-q-sigungu"
          className="sp-input"
          aria-label="시·군·구"
          placeholder="시·군·구 (예: 마포구)"
          value={sigungu}
          onChange={(e) => setSigungu(e.target.value)}
          onBlur={() => save({ sido: sido || undefined, sigungu: sigungu.trim() || undefined })}
        />
      </div>
    </fieldset>
  )
}

function ClosureStatusQuestion({
  value,
  onChange,
}: {
  value: SupportClosureStatus | undefined
  onChange: ExtraQuestionsProps['onChange']
}) {
  return (
    <fieldset className="sp-field">
      <legend className="sp-field__label">{FIELD_META.closureStatus.name}</legend>
      <div className="sp-field__row">
        {(Object.keys(CLOSURE_STATUS_TEXT) as SupportClosureStatus[]).map((status) => (
          <label key={status} className="sp-choice">
            <input
              type="radio"
              name="sp-q-closureStatus"
              value={status}
              checked={value === status}
              onChange={() => onChange({ closureStatus: status })}
            />
            <span>{CLOSURE_STATUS_TEXT[status]}</span>
          </label>
        ))}
        {value && (
          <button type="button" className="sp-text-button" onClick={() => onChange({ closureStatus: undefined })}>
            답 지우기
          </button>
        )}
      </div>
    </fieldset>
  )
}

function NumberQuestion({
  id,
  label,
  unit,
  value,
  onCommit,
}: {
  id: string
  label: string
  unit: string
  value: number | undefined
  onCommit: (value: number | undefined) => void
}) {
  const [text, setText] = useState(value === undefined ? '' : String(value))
  const invalid = text.trim() !== '' && toNumber(text) === undefined

  return (
    <div className="sp-field">
      <label className="sp-field__label" htmlFor={`sp-q-${id}`}>
        {label}
      </label>
      <div className="sp-field__row">
        <input
          id={`sp-q-${id}`}
          className="sp-input sp-input--number"
          inputMode="decimal"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={() => {
            if (!invalid) onCommit(toNumber(text))
          }}
          aria-invalid={invalid}
          aria-describedby={invalid ? `sp-q-${id}-error` : undefined}
        />
        <span>{unit}</span>
      </div>
      {invalid && (
        <p id={`sp-q-${id}-error`} className="sp-error">
          0 이상의 숫자로 입력해 주세요.
        </p>
      )}
    </div>
  )
}
