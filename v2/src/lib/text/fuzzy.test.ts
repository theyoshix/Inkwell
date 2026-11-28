import { describe, expect, it } from 'vitest'
import { fuzzyFilter, fuzzyScore } from './fuzzy'

describe('fuzzy', () => {
  it('rejects non-subsequences', () => {
    expect(fuzzyScore('xyz', 'The Glass Marsh')).toBeNull()
  })

  it('ranks word-start and contiguous matches higher', () => {
    const titles = ['Ashfall', 'The Glass Marsh', 'The Lantern Road']
    expect(fuzzyFilter('gm', titles, (t) => t)[0]).toBe('The Glass Marsh')
    expect(fuzzyFilter('ash', titles, (t) => t)[0]).toBe('Ashfall')
  })
})
