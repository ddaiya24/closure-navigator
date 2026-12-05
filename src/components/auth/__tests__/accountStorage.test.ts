import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fingerprint } from '@/lib/auth'
import { SYNC_META_KEY, applyAccountData, clearAccountData, collectLocalChanges, readSyncMeta } from '../accountStorage'

const DIAG = 'closure-navigator:diagnosis:v1'
const FIN = 'closure-navigator:finance:v1'

function memoryStorage(): Storage {
  const data = new Map<string, string>()
  return {
    get length() {
      return data.size
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (key) => void data.delete(key),
    setItem: (key, value) => void data.set(key, String(value)),
  }
}

let storage: Storage
let events: string[]
beforeEach(() => {
  storage = memoryStorage()
  events = []
  // 테스트 환경(node)에는 브라우저가 없어 필요한 것만 흉내 낸다
  vi.stubGlobal('StorageEvent', class extends Event {
    key: string | null
    constructor(type: string, init: { key?: string | null } = {}) {
      super(type)
      this.key = init.key ?? null
    }
  })
  vi.stubGlobal('window', { localStorage: storage, dispatchEvent: (e: Event & { key?: string }) => events.push(e.key ?? e.type) })
})
afterEach(() => vi.unstubAllGlobals())

describe('applyAccountData', () => {
  it('계정 값으로 덮어쓰고, 계정에 없는 키와 다시 계산되는 사본은 지운다', () => {
    storage.setItem(FIN, 'old')
    storage.setItem('closure-navigator:support-estimate:v1', 'copy')
    applyAccountData('u1', { [DIAG]: '{"d":1}' })
    expect(storage.getItem(DIAG)).toBe('{"d":1}')
    expect(storage.getItem(FIN)).toBeNull()
    expect(storage.getItem('closure-navigator:support-estimate:v1')).toBeNull()
    expect(readSyncMeta()).toEqual({ userId: 'u1', synced: { [DIAG]: fingerprint('{"d":1}') } })
    expect(events).toContain(DIAG) // 저장소 구독자에게 알림
  })
  it('회원가입 직후(빈 계정)는 이 브라우저의 정보를 모두 비운다', () => {
    storage.setItem(DIAG, 'demo')
    applyAccountData('u2')
    expect(storage.getItem(DIAG)).toBeNull()
  })
})

describe('collectLocalChanges', () => {
  it('마지막으로 맞춘 뒤 바뀌거나 지운 값만 고른다', () => {
    applyAccountData('u1', { [DIAG]: 'a', [FIN]: 'f' })
    const meta = readSyncMeta()!
    expect(collectLocalChanges(meta)).toEqual({})
    storage.setItem(DIAG, 'b')
    storage.removeItem(FIN)
    storage.setItem('closure-navigator:roadmap-progress:v1', 'p')
    expect(collectLocalChanges(meta)).toEqual({ [DIAG]: 'b', [FIN]: null, 'closure-navigator:roadmap-progress:v1': 'p' })
  })
  it('올리지 않는 키(사본·커뮤니티)는 무시한다', () => {
    applyAccountData('u1')
    storage.setItem('closure-navigator:support-estimate:v1', 'x')
    expect(collectLocalChanges(readSyncMeta()!)).toEqual({})
  })
})

describe('clearAccountData', () => {
  it('로그아웃하면 계정 값과 동기화 기록을 지운다', () => {
    applyAccountData('u1', { [DIAG]: 'a' })
    clearAccountData()
    expect(storage.getItem(DIAG)).toBeNull()
    expect(storage.getItem(SYNC_META_KEY)).toBeNull()
  })
})
