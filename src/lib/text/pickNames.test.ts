import { describe, expect, it } from 'vitest'
import { nameScore, pickByName } from './pickNames'

describe('nameScore', () => {
  it('ranks the name itself, then its start, then its words, then the middle of one', () => {
    expect(['voss', 'Vo', 'cap voss', 'oss', 'x'].map((q) => nameScore(q, 'Voss'))).toEqual([4, 3, null, 1, null])
    expect(nameScore('captain v', 'Captain Voss')).toBe(3)
    expect(nameScore('voss cap', 'Captain Voss')).toBe(2)
  })

  it('ignores accents, capitals and extra spaces', () => {
    expect(nameScore('eloise', 'Éloïse')).toBe(4)
    expect(nameScore('  THE   wake ', 'The Wake')).toBe(4)
  })

  it('does not take letters scattered through a name for a match', () => {
    expect(nameScore('wren', 'The Weathered Crone')).toBeNull()
  })

  it('fits everything while nothing is typed', () => {
    expect(nameScore(' ', 'Anyone')).toBe(0)
  })
})

describe('pickByName', () => {
  const people = [
    { name: 'Annabel', also: [] },
    { name: 'Joanna', also: ['Ann'] },
    { name: 'Hanna', also: [] },
    { name: 'Tomas', also: ['the Lantern'] },
  ]
  const find = (q: string) => pickByName(q, people, (p) => [p.name, ...p.also]).map((p) => p.name)

  it('puts the best fit first, by any of its names', () => {
    expect(find('ann')).toEqual(['Joanna', 'Annabel', 'Hanna'])
    expect(find('lantern')).toEqual(['Tomas'])
  })

  it('keeps the given order when nothing is typed', () => {
    expect(find('')).toEqual(['Annabel', 'Joanna', 'Hanna', 'Tomas'])
  })
})
