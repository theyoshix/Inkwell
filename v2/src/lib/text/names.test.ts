import { describe, expect, it } from 'vitest'
import { findNewNames, nameInitial } from './names'

const names = (text: string, known: string[] = []) => findNewNames(text, known).map((n) => n.name)

describe('findNewNames', () => {
  it('finds capitalised names mid-sentence', () => {
    expect(names('The lantern woke when Wren touched it.')).toEqual(['Wren'])
  })

  it('needs a sentence-opening word to come up again', () => {
    expect(names('Wren ran. The road was long.')).toEqual([])
    expect(names('Wren ran. Wren stopped.')).toEqual(['Wren'])
  })

  it('never counts common openers, pronouns, days or contractions', () => {
    expect(names('When she left. When he came back on Tuesday. I said no. I\'m sure. I\'m tired. Don\'t. Don\'t go.')).toEqual([])
  })

  it('keeps multi-word names and titles together, and drops a leading "The"', () => {
    expect(names('They crossed into the Glass Marsh at dusk. The Glass Marsh was cold.')).toEqual(['Glass Marsh'])
    expect(names('She trusted Captain Ilse Varn.')).toEqual(['Captain Ilse Varn'])
    expect(names('He swore to the Order of the Ash.')).toEqual(['Order of the Ash'])
  })

  it('strips possessives', () => {
    expect(names("They took Wren's lantern.")).toEqual(['Wren'])
  })

  it('leaves out names the codex covers, whole or in part', () => {
    expect(names('Mira met Captain Voss. Later Voss left.', ['Mira', 'Captain Voss'])).toEqual([])
    expect(names('Then Mira Ashby arrived.', ['Mira'])).toEqual([])
  })

  it('treats words after a quote as sentence starts', () => {
    expect(names('"Run," she said.')).toEqual([])
  })

  it('guesses people and places from the words around them', () => {
    const spotted = findNewNames('Wren said nothing. They rode to Hollowmere, and Captain Brask waited in Hollowmere.', [])
    expect(spotted).toEqual(
      expect.arrayContaining([
        { name: 'Hollowmere', count: 2, guess: 'location' },
        { name: 'Captain Brask', count: 1, guess: 'character' },
      ]),
    )
  })

  it('puts the most mentioned first', () => {
    expect(names('Then Ada came. Then Bex came. Then Bex left.')).toEqual(['Bex', 'Ada'])
  })
})

describe('nameInitial', () => {
  it('skips titles and "the", but never the last word', () => {
    expect(nameInitial('Captain Voss')).toBe('V')
    expect(nameInitial('The Glass Marsh')).toBe('G')
    expect(nameInitial('Dr. Halloway')).toBe('H')
    expect(nameInitial('mira')).toBe('M')
    expect(nameInitial('Captain')).toBe('C')
    expect(nameInitial('')).toBe('')
  })
})

