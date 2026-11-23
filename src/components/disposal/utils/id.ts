// crypto.randomUUID는 보안 연결(https·localhost)에서만 있다. 같은 와이파이의 http 주소로 열 때를 위해 대체 값을 쓴다.
let fallbackSeq = 0

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  fallbackSeq += 1
  return `id-${Date.now().toString(36)}-${fallbackSeq}-${Math.random().toString(36).slice(2, 8)}`
}
