import { describe, expect, it } from 'vitest'
import { validateLoginId } from '../loginId'

describe('validateLoginId', () => {
  it('영문·숫자를 섞은 8자 이상이면 통과하고 소문자로 돌려준다', () => {
    expect(validateLoginId('Cafe2024')).toEqual({ ok: true, loginId: 'cafe2024' })
    expect(validateLoginId('  abc12345  ')).toEqual({ ok: true, loginId: 'abc12345' })
  })
  it('8자 미만은 거절', () => {
    expect(validateLoginId('abc1234')).toMatchObject({ ok: false, message: expect.stringContaining('8자 이상') })
  })
  it('20자 초과는 거절', () => {
    expect(validateLoginId('a1'.repeat(11)).ok).toBe(false)
  })
  it('영문만·숫자만은 거절', () => {
    expect(validateLoginId('abcdefgh')).toMatchObject({ ok: false, message: '영문과 숫자를 둘 다 섞어 주세요.' })
    expect(validateLoginId('12345678')).toMatchObject({ ok: false, message: '영문과 숫자를 둘 다 섞어 주세요.' })
  })
  it('한글·기호·공백은 거절', () => {
    expect(validateLoginId('카페cafe1234').ok).toBe(false)
    expect(validateLoginId('cafe_1234').ok).toBe(false)
    expect(validateLoginId('cafe 1234').ok).toBe(false)
  })
  it('빈 값', () => {
    expect(validateLoginId('   ')).toEqual({ ok: false, message: '아이디를 입력해 주세요.' })
  })
})
