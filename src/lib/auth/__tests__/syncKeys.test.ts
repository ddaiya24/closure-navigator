import { describe, expect, it } from 'vitest'
import { DISPOSAL_STORAGE_KEY } from '@/lib/disposal'
import { MAX_SYNC_VALUE_CHARS, fingerprint, isSyncedKey, toSyncValue } from '../syncKeys'

describe('isSyncedKey', () => {
  it('진단·재무는 올리고, 다시 계산되는 사본은 올리지 않는다', () => {
    expect(isSyncedKey('closure-navigator:diagnosis:v1')).toBe(true)
    expect(isSyncedKey('closure-navigator:finance:v1')).toBe(true)
    expect(isSyncedKey('closure-navigator:support-estimate:v1')).toBe(false)
    expect(isSyncedKey(1)).toBe(false)
  })
})

describe('toSyncValue', () => {
  it('물품 정리는 사진 data URL을 빼고 올린다', () => {
    const raw = JSON.stringify({
      version: 1,
      priceCache: {},
      usage: null,
      session: {
        photos: [{ id: 'p1', fileName: 'a.jpg', originalBytes: 1, width: 1, height: 1, bytes: 1, mediaType: 'image/jpeg', dataUrl: 'data:image/jpeg;base64,AAAA' }],
        analysis: {},
        items: [],
        itemsConfirmed: false,
        step: 'list',
        confirmedPrices: null,
        listings: {},
        customCovers: { x: 'data:image/jpeg;base64,BBBB' },
        sales: {},
        photosDropped: false,
        updatedAt: '2026-12-05T00:00:00Z',
      },
    })
    const value = JSON.parse(toSyncValue(DISPOSAL_STORAGE_KEY, raw)!)
    expect(value.session.photos[0].dataUrl).toBeNull()
    expect(value.session.customCovers).toEqual({})
    expect(value.session.photosDropped).toBe(true)
  })
  it('너무 크면 올리지 않는다', () => {
    expect(toSyncValue('closure-navigator:finance:v1', 'x'.repeat(MAX_SYNC_VALUE_CHARS + 1))).toBeNull()
  })
  it('그 밖의 값은 그대로', () => {
    expect(toSyncValue('closure-navigator:diagnosis:v1', '{"a":1}')).toBe('{"a":1}')
  })
})

describe('fingerprint', () => {
  it('같은 값은 같고 다른 값은 다르다', () => {
    expect(fingerprint('abc')).toBe(fingerprint('abc'))
    expect(fingerprint('abc')).not.toBe(fingerprint('abd'))
  })
})
