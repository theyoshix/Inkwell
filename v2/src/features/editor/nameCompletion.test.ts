import { describe, expect, it } from 'vitest'
import { completableNames, completionFor } from './nameCompletion'

const names = completableNames(['Captain Voss', 'Voss', 'Mira', 'Hollowmere', 'the captain', 'Al'])

describe('completionFor', () => {
  it('completes a name from its first letters', () => {
    expect(completionFor('Then Vo', names)).toEqual({ name: 'Voss', rest: 'ss' })
    expect(completionFor('into Holl', names)).toEqual({ name: 'Hollowmere', rest: 'owmere' })
  })

  it('prefers the longest match already typed', () => {
    expect(completionFor('asked Captain V', names)).toEqual({ name: 'Captain Voss', rest: 'oss' })
  })

  it('needs a capital, two letters, and the start of a word', () => {
    expect(completionFor('then vo', names)).toBeNull()
    expect(completionFor('Then V', names)).toBeNull()
    expect(completionFor('Kavo', names)).toBeNull()
    expect(completionFor('AMira', names)).toBeNull()
  })

  it('offers nothing once the name is complete', () => {
    expect(completionFor('Mira', names)).toBeNull()
  })
})

describe('completableNames', () => {
  it('keeps capitalised names longer than two letters', () => {
    expect(names).toEqual(['Captain Voss', 'Voss', 'Mira', 'Hollowmere'])
  })
})
