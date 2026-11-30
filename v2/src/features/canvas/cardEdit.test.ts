import { describe, expect, it } from 'vitest'
import { editOutcome } from './cardEdit'

describe('editOutcome', () => {
  it('names a card with what was typed', () => {
    expect(editOutcome(true, '  Mira ')).toEqual({ action: 'rename', name: 'Mira' })
    expect(editOutcome(false, 'Captain Voss')).toEqual({ action: 'rename', name: 'Captain Voss' })
  })

  it('removes a new card left unnamed, and keeps an existing one as it was', () => {
    expect(editOutcome(true, '')).toEqual({ action: 'remove' })
    expect(editOutcome(true, null)).toEqual({ action: 'remove' })
    expect(editOutcome(false, '   ')).toEqual({ action: 'keep' })
    expect(editOutcome(false, null)).toEqual({ action: 'keep' })
  })
})
