import { describe, expect, it } from 'vitest'
import { createDemoState } from '../data/demoData'
import { createLocalStorageRepository, sanitizeState } from '../services/financeStorage'
import { formatMoney, formatSignedMoney, parseMoneyInput } from '../utils/format'

function memoryStorage() {
  const map = new Map<string, string>()
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  }
}

describe('financeStorage', () => {
  it('저장 후 다시 불러오면 동일한 데이터 (새로고침 후 유지)', async () => {
    const storage = memoryStorage()
    const state = createDemoState()
    state.checklist = { vatClosureReturn: true }
    await createLocalStorageRepository(storage).save(state)

    const loaded = await createLocalStorageRepository(storage).load()
    expect(loaded?.profile).toEqual(state.profile)
    expect(loaded?.inputs).toEqual(state.inputs)
    expect(loaded?.checklist).toEqual({ vatClosureReturn: true })
    expect(loaded?.scenarios).toEqual(state.scenarios)
  })

  it('저장된 데이터가 없으면 null', async () => {
    expect(await createLocalStorageRepository(memoryStorage()).load()).toBeNull()
  })

  it('손상된 JSON은 null', async () => {
    const storage = memoryStorage()
    storage.setItem('closure-navigator:finance:v1', '{broken')
    expect(await createLocalStorageRepository(storage).load()).toBeNull()
  })

  it('잘못된 금액 값은 미입력으로 보정한다', () => {
    const raw = JSON.parse(JSON.stringify(createDemoState()))
    raw.inputs.assets.cash = -500
    raw.inputs.expenses.demolition = 'abc'
    const s = sanitizeState(raw)!
    expect(s.inputs.assets.cash).toBeNull()
    expect(s.inputs.expenses.demolition).toBeNull()
    expect(s.inputs.expenses.estimatedTax).toBe('unknown')
  })

  it('clear 후에는 비어 있다', async () => {
    const storage = memoryStorage()
    const repo = createLocalStorageRepository(storage)
    await repo.save(createDemoState())
    await repo.clear()
    expect(await repo.load()).toBeNull()
  })
})

describe('금액 입력 검증·표시', () => {
  it('콤마가 포함된 숫자를 허용한다', () => {
    expect(parseMoneyInput('1,234,000')).toEqual({ ok: true, value: 1_234_000 })
  })
  it('빈 값은 미입력(null), 0은 0원', () => {
    expect(parseMoneyInput('')).toEqual({ ok: true, value: null })
    expect(parseMoneyInput('0')).toEqual({ ok: true, value: 0 })
  })
  it('음수·소수·문자는 거부한다', () => {
    expect(parseMoneyInput('-1000').ok).toBe(false)
    expect(parseMoneyInput('12.5').ok).toBe(false)
    expect(parseMoneyInput('abc').ok).toBe(false)
    expect(parseMoneyInput('1e9').ok).toBe(false)
  })
  it('1조 원 초과는 거부한다', () => {
    expect(parseMoneyInput('1000000000001').ok).toBe(false)
  })
  it('원 / 만원 단위 표시', () => {
    expect(formatMoney(12_345_678)).toBe('12,345,678원')
    expect(formatMoney(12_345_678, 'manwon')).toBe('1,234.6만원')
    expect(formatSignedMoney(-50_000)).toBe('−50,000원')
  })
})
