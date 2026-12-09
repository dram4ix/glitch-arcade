import {describe, expect, it} from 'vitest'
import {localProfileAddress, localProfileAlias} from '../src/core/profileAlias'

describe('public local profile aliases', () => {
  it('uses the same namespace for a returning alias regardless of case or whitespace', () => {
    const address = localProfileAddress('  Pixel-Fox_2 ')
    expect(address).toBe('pixel-fox_2@arcade-profile.invalid')
    expect(localProfileAlias(address!)).toBe('pixel-fox_2')
    expect(localProfileAddress('pixel-fox_2')).toBe(address)
    expect(localProfileAddress('pixel-owl')).not.toBe(address)
  })

  it.each(['', 'ab', 'x'.repeat(25), 'u@example.com', 'one two', '../one', '_test', 'test-'])(
    'rejects invalid alias %j', alias => expect(localProfileAddress(alias)).toBeNull(),
  )

  it('handles both supported length limits and keeps old email profiles anonymous in the public build', () => {
    expect(localProfileAddress('abc')).not.toBeNull()
    expect(localProfileAddress('x'.repeat(24))).not.toBeNull()
    expect(localProfileAlias('demo@example.com')).toBeNull()
    expect(localProfileAlias('!@arcade-profile.invalid')).toBeNull()
  })
})
