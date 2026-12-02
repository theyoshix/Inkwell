import { describe, expect, it } from 'vitest'
import { createNameMatcher, splitReferences, type ReferenceTarget } from './references'

const targets: ReferenceTarget[] = [
  { id: 'voss', kind: 'character', names: ['Captain Voss', 'Voss', 'the captain'] },
  { id: 'mira', kind: 'character', names: ['Mira'] },
  { id: 'c2', kind: 'chapter', names: ['Ashfall'] },
  { id: 'al', kind: 'character', names: ['Al'] },
]
const refs = (text: string) => splitReferences(text, targets).filter((p) => p.ref).map((p) => `${p.text}→${p.ref!.id}`)

describe('splitReferences', () => {
  it('finds names, aliases and chapter titles, longest first', () => {
    expect(refs('Captain Voss follows Mira into Ashfall. Voss is patient.')).toEqual(['Captain Voss→voss', 'Mira→mira', 'Ashfall→c2', 'Voss→voss'])
  })

  it('matches any case but never inside a word', () => {
    expect(refs('Does THE CAPTAIN know? Miranda does.')).toEqual(['THE CAPTAIN→voss'])
  })

  it('needs the capital a name has, so common words stay words', () => {
    const lore: ReferenceTarget[] = [{ id: 'rain', kind: 'lore', names: ['Rain'] }]
    expect(splitReferences('The rain had stopped. Rain was a god.', lore).filter((p) => p.ref).map((p) => p.text)).toEqual(['Rain'])
  })

  it('leaves very short names alone', () => {
    expect(refs('Al waved.')).toEqual([])
  })

  it('keeps every bit of the text, in order', () => {
    const text = 'So Mira, then Voss.'
    expect(splitReferences(text, targets).map((p) => p.text).join('')).toBe(text)
  })
})

describe('createNameMatcher', () => {
  it('gives positions, and never matches inside a longer word', () => {
    const match = createNameMatcher([{ id: 'mira', kind: 'character', names: ['Mira'] }])
    expect(match('Mira met Miranda.').map((m) => [m.from, m.to])).toEqual([[0, 4]])
  })
})
