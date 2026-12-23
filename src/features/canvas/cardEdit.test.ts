import { describe, expect, it } from 'vitest'
import { typedName } from './cardEdit'

describe('typedName', () => {
  it('names a card with what was typed', () => {
    expect(typedName('  Mira ')).toBe('Mira')
  })

  it('leaves the card alone when nothing was typed or the edit was cancelled', () => {
    expect(typedName('')).toBeNull()
    expect(typedName('   ')).toBeNull()
    expect(typedName(null)).toBeNull()
  })
})
