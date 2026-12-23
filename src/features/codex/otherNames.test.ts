import { describe, expect, it } from 'vitest'
import { namesToText, textToNames } from './otherNames'

describe('other names as text', () => {
  it('comes back as it went in, commas in a name included', () => {
    for (const names of [[], ['Mi'], ['Mi', 'the lantern-keeper'], ['Voss, Captain'], ['Voss, Captain', 'the Captain']]) {
      expect(textToNames(namesToText(names))).toEqual(names)
    }
  })

  it('reads as a plain list', () => {
    expect(namesToText(['Mi', 'the lantern-keeper'])).toBe('Mi, the lantern-keeper')
  })

  it('drops blanks, repeats and stray spaces while typing', () => {
    expect(textToNames(' Mi ,, the  keeper, mi,')).toEqual(['Mi', 'the keeper'])
    expect(textToNames('')).toEqual([])
  })
})
