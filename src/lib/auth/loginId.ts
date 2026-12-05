/**
 * 로그인 아이디 규칙 (순수 함수, 서버·브라우저 공용, 2026-12-05).
 * - 영문과 숫자만, 8~20자. 영문만은 되고 숫자만은 안 된다 (영문이 하나 이상, 2026-12-05 사용자 결정)
 * - 대소문자는 구분하지 않는다: 'Cafe2024a'와 'cafe2024a'는 같은 아이디 (저장·비교는 소문자로)
 */

export const LOGIN_ID_MIN = 8
export const LOGIN_ID_MAX = 20

/** 화면에 보여 줄 규칙 문구 */
export const LOGIN_ID_RULE_TEXT = `영문 또는 영문·숫자 ${LOGIN_ID_MIN}자 이상 (최대 ${LOGIN_ID_MAX}자, 숫자만은 안 돼요)`

export type LoginIdCheck = { ok: true; loginId: string } | { ok: false; message: string }

/** 아이디 형식 검사. 통과하면 비교·저장에 쓰는 소문자 아이디를 돌려준다 */
export function validateLoginId(input: string): LoginIdCheck {
  const value = input.trim()
  if (!value) return { ok: false, message: '아이디를 입력해 주세요.' }
  if (!/^[A-Za-z0-9]+$/.test(value)) return { ok: false, message: '영문과 숫자만 쓸 수 있어요. 공백·한글·기호는 뺄게요.' }
  if (value.length < LOGIN_ID_MIN) return { ok: false, message: `${LOGIN_ID_MIN}자 이상으로 만들어 주세요. (지금 ${value.length}자)` }
  if (value.length > LOGIN_ID_MAX) return { ok: false, message: `${LOGIN_ID_MAX}자 이하로 만들어 주세요.` }
  if (!/[A-Za-z]/.test(value)) return { ok: false, message: '숫자만으로는 만들 수 없어요. 영문을 하나 이상 넣어 주세요.' }
  return { ok: true, loginId: value.toLowerCase() }
}
