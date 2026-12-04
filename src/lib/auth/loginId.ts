/**
 * 로그인 아이디 규칙 (순수 함수, 서버·브라우저 공용, 2026-12-05).
 * - 영문과 숫자만, 둘 다 하나 이상 섞어서, 8~20자
 * - 대소문자는 구분하지 않는다: 'Cafe2024a'와 'cafe2024a'는 같은 아이디 (저장·비교는 소문자로)
 */

export const LOGIN_ID_MIN = 8
export const LOGIN_ID_MAX = 20

/** 화면에 보여 줄 규칙 문구 */
export const LOGIN_ID_RULE_TEXT = `영문과 숫자를 섞어 ${LOGIN_ID_MIN}자 이상 (최대 ${LOGIN_ID_MAX}자)`

export type LoginIdCheck = { ok: true; loginId: string } | { ok: false; message: string }

/** 아이디 형식 검사. 통과하면 비교·저장에 쓰는 소문자 아이디를 돌려준다 */
export function validateLoginId(input: string): LoginIdCheck {
  const value = input.trim()
  if (!value) return { ok: false, message: '아이디를 입력해 주세요.' }
  if (!/^[A-Za-z0-9]+$/.test(value)) return { ok: false, message: '영문과 숫자만 쓸 수 있어요. 공백·한글·기호는 뺄게요.' }
  if (value.length < LOGIN_ID_MIN) return { ok: false, message: `${LOGIN_ID_MIN}자 이상으로 만들어 주세요. (지금 ${value.length}자)` }
  if (value.length > LOGIN_ID_MAX) return { ok: false, message: `${LOGIN_ID_MAX}자 이하로 만들어 주세요.` }
  if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) return { ok: false, message: '영문과 숫자를 둘 다 섞어 주세요.' }
  return { ok: true, loginId: value.toLowerCase() }
}
