import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createSpellCore, type SpellCore } from './engine/hunspellCore'
import { matchCase, normalizeWord, shouldCheck, tokenize } from './tokenize'

describe('tokenize', () => {
  it('finds words with offsets, keeping apostrophes and splitting hyphens', () => {
    const text = 'Mira’s well-known lantern, 3rd try, 1920s.'
    expect(tokenize(text).map((t) => t.word)).toEqual(['Mira’s', 'well', 'known', 'lantern', 'try'])
    const [first] = tokenize(text)
    expect(text.slice(first.from, first.to)).toBe('Mira’s')
  })

  it('keeps elisions and the Catalan middle dot inside a word', () => {
    expect(tokenize('l’homme, col·lecció i l’home').map((t) => t.word)).toEqual(['l’homme', 'col·lecció', 'i', 'l’home'])
  })

  it('skips single letters, ALL-CAPS and inner capitals', () => {
    expect(['a', 'NASA', 'iPhone', 'McAllister', 'lantern'].filter(shouldCheck)).toEqual(['lantern'])
  })

  it('normalizes curly apostrophes and matches case', () => {
    expect(normalizeWord('don’t')).toBe("don't")
    expect(matchCase('Teh', 'the')).toBe('The')
    expect(matchCase('TEH', 'the')).toBe('THE')
    expect(matchCase('teh', 'the')).toBe('the')
  })
})

// The packages' "exports" hide their files, so read them by path (as the Vite alias does).
const dictionary = (pkg: string) => {
  const dir = fileURLToPath(new URL(`../../../node_modules/dictionary-${pkg}/`, import.meta.url))
  return createSpellCore(readFileSync(join(dir, 'index.aff'), 'utf8'), readFileSync(join(dir, 'index.dic'), 'utf8'))
}

describe('Hunspell with the bundled English dictionaries', () => {
  let american: SpellCore
  let british: SpellCore
  beforeAll(async () => {
    american = await dictionary('en')
    british = await dictionary('en-gb')
  })
  afterAll(() => [american, british].forEach((d) => d.dispose()))
  const uk = ['colour', 'realise', 'travelling', 'centre', 'organisation']
  const usa = ['color', 'realize', 'traveling', 'center']

  it('accepts real words, contractions and sentence-case', () => {
    expect(['lantern', 'The', "don't", 'reflected'].every((w) => american.correct(w))).toBe(true)
  })

  it('flags misspellings and suggests fixes', () => {
    expect(american.correct('lanturn')).toBe(false)
    expect(american.suggest('lanturn', 5)).toContain('lantern')
  })

  it('accepts British spellings and flags American ones in the British dictionary', () => {
    expect(uk.every((w) => british.correct(w))).toBe(true)
    expect(usa.some((w) => british.correct(w))).toBe(false)
    expect(british.suggest('color', 5)).toContain('colour')
  })

  it('while the American dictionary does the reverse', () => {
    expect(usa.every((w) => american.correct(w))).toBe(true)
    expect(['colour', 'centre', 'travelling'].some((w) => american.correct(w))).toBe(false)
  })
})

describe('Hunspell with the other bundled dictionaries', () => {
  // [package, words it knows, a misspelling, the fix it should suggest]
  const cases: [string, string[], string, string][] = [
    ['es', ['corazón', 'niños'], 'korazon', 'razonador'],
    ['fr', ["l'homme", 'château'], 'chatau', 'chat'],
    ['pt', ['coração', 'você'], 'coracao', 'coração'],
    ['pt-pt', ['facto', 'coração'], 'coracao', 'coração'],
    ['nl', ['fiets', "auto's"], 'fietz', 'fiets'],
    ['sv', ['kärlek', 'huset'], 'kärlik', 'kärlek'],
    ['da', ['kærlighed', 'huset'], 'kærlihed', 'kærlighed'],
    ['pl', ['miłość', 'książka'], 'miłośc', 'miłość'],
    ['ca', ["l'home", 'col·lecció'], 'colleccio', 'col·lecció'],
    ['ru', ['любовь', 'дом'], 'любов', 'любовь'],
  ]
  it.each(cases)('%s knows its words and suggests fixes', async (pkg, known, wrong, fix) => {
    const core = await dictionary(pkg)
    try {
      expect(known.filter((w) => !core.correct(w))).toEqual([])
      expect(core.correct(wrong)).toBe(false)
      expect(core.suggest(wrong, 5)).toContain(fix)
    } finally {
      core.dispose()
    }
  })
})
