import { describe, expect, it } from 'vitest'
import type { CodexEntry } from '@/domain/types'
import { nameFromSelection } from './selectionName'

const codex: Record<string, CodexEntry> = {
  voss: { id: 'voss', kind: 'character', name: 'Captain Voss', aliases: ['Voss'], summary: '', fields: {} },
}

describe('nameFromSelection', () => {
  it('trims quotes, punctuation and a possessive', () => {
    expect(nameFromSelection('“Wren’s,” ', codex)).toBe('Wren')
    expect(nameFromSelection(' the Saltmarrow Docks. ', codex)).toBe('the Saltmarrow Docks')
  })

  it('offers nothing for what the codex already knows (any case)', () => {
    expect(nameFromSelection('Voss', codex)).toBeNull()
    expect(nameFromSelection('captain voss', codex)).toBeNull()
  })

  it('offers nothing for long or multi-line selections, or ones with no letters', () => {
    expect(nameFromSelection('She ran down the road and then she kept running', codex)).toBeNull()
    expect(nameFromSelection('Wren\nAshby', codex)).toBeNull()
    expect(nameFromSelection('… — 12', codex)).toBeNull()
    expect(nameFromSelection('', codex)).toBeNull()
  })
})
