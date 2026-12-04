import { describe, expect, it } from 'vitest'
import {
  changePassword,
  createEncryption,
  exportDataKey,
  importRememberedKey,
  isSealed,
  keyFits,
  newRecoveryKey,
  openBytes,
  openText,
  passwordProblem,
  readHeader,
  sealBytes,
  sealText,
  tidyRecoveryKey,
  unlockWithPassword,
  unlockWithRecoveryKey,
} from './sealing'

const text = (s: string) => new TextEncoder().encode(s)

describe('project encryption', () => {
  it('opens with the password or the recovery key, and nothing else', async () => {
    const recovery = newRecoveryKey()
    expect(recovery).toMatch(/^[0-9A-HJKMNP-TV-Z]{5}(-[0-9A-HJKMNP-TV-Z]{5}){4}$/)
    const { key, header } = await createEncryption('lantern road', recovery)
    expect(JSON.stringify(header)).not.toContain('lantern road')
    expect(readHeader(JSON.stringify(header))).toEqual(header)

    const sealed = await sealBytes(key, text('Mira left at dawn.'))
    expect(isSealed(sealed)).toBe(true)
    const byPassword = await unlockWithPassword(header, 'lantern road')
    const byRecovery = await unlockWithRecoveryKey(header, ` ${recovery.toLowerCase().replace(/-/g, ' ')} `)
    for (const k of [byPassword, byRecovery]) expect(new TextDecoder().decode(await openBytes(k!, sealed))).toBe('Mira left at dawn.')
    expect(await unlockWithPassword(header, 'Lantern road')).toBeNull()
    expect(await unlockWithRecoveryKey(header, newRecoveryKey())).toBeNull()
  })

  it('changes the password without changing the key or the recovery key', async () => {
    const recovery = newRecoveryKey()
    const project = await createEncryption('first password', recovery)
    const header = await changePassword(project, 'second password')
    expect(await unlockWithPassword(header, 'first password')).toBeNull()
    const key = (await unlockWithPassword(header, 'second password'))!
    expect(await keyFits(header, key)).toBe(true)
    expect(await unlockWithRecoveryKey(header, recovery)).not.toBeNull()
  })

  it('remembers a key as text, and knows when one belongs to another project', async () => {
    const a = await createEncryption('password a', newRecoveryKey())
    const b = await createEncryption('password b', newRecoveryKey())
    const back = (await importRememberedKey(await exportDataKey(a.key)))!
    expect(await keyFits(a.header, back)).toBe(true)
    expect(await keyFits(b.header, back)).toBe(false)
    expect(await importRememberedKey('not a key')).toBeNull()
  })

  it('refuses changed files and leaves plain ones plain', async () => {
    const { key } = await createEncryption('password a', newRecoveryKey())
    const sealed = await sealBytes(key, text('{"title":"The Ember Lantern"}'))
    sealed[sealed.length - 1] ^= 1
    await expect(openBytes(key, sealed)).rejects.toThrow('A file of this project couldn’t be decrypted')
    expect(isSealed(text('{"title":"The Ember Lantern"}'))).toBe(false)
    const stored = await sealText(key, 'Ashfall')
    expect(stored.startsWith('inkwell-sealed:')).toBe(true)
    expect(await openText(key, stored)).toBe('Ashfall')
  })

  it('checks passwords, recovery keys typed loosely and headers', () => {
    expect(passwordProblem('short')).toBe('Use at least 8 characters.')
    expect(passwordProblem('long enough')).toBeNull()
    expect(tidyRecoveryKey('abcdo-il123')).toBe('ABCD011123')
    expect(readHeader('{"format":"inkwell-encryption","version":2}')).toBeNull()
    expect(readHeader('nope')).toBeNull()
  })
})
