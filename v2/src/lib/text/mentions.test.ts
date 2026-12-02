import { describe, expect, it } from 'vitest'
import { mentionCount } from './mentions'

describe('mentionCount', () => {
  it('counts whole words in any case', () => {
    expect(mentionCount(['Voss'], 'Voss ran. voss hid. Vossberg stayed.')).toBe(2)
  })

  it('counts a mention once even when a name contains an alias', () => {
    expect(mentionCount(['Captain Voss', 'Voss'], 'Captain Voss came. Later Voss left.')).toBe(2)
  })

  it('ignores empty names and empty text', () => {
    expect(mentionCount(['', '  '], 'anything')).toBe(0)
    expect(mentionCount(['Voss'], '')).toBe(0)
  })
})
