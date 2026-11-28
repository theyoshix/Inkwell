import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { createSpellCore } from './engine/nspellCore'
import { matchCase, normalizeWord, shouldCheck, tokenize } from './tokenize'

describe('tokenize', () => {
  it('finds words with offsets, keeping apostrophes and splitting hyphens', () => {
    const text = 'Mira’s well-known lantern, 3rd try, 1920s.'
    expect(tokenize(text).map((t) => t.word)).toEqual(['Mira’s', 'well', 'known', 'lantern', 'try'])
    const [first] = tokenize(text)
    expect(text.slice(first.from, first.to)).toBe('Mira’s')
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

describe('nspell core with the bundled en dictionary', () => {
  // The package's "exports" hide its files, so read them by path (as the Vite alias does).
  const pkg = fileURLToPath(new URL('../../../node_modules/dictionary-en/', import.meta.url))
  const core = createSpellCore(readFileSync(join(pkg, 'index.aff'), 'utf8'), readFileSync(join(pkg, 'index.dic'), 'utf8'))

  it('accepts real words, contractions and sentence-case', () => {
    expect(['lantern', 'The', "don't", 'reflected'].every((w) => core.correct(w))).toBe(true)
  })

  it('flags misspellings and suggests fixes', () => {
    expect(core.correct('lanturn')).toBe(false)
    expect(core.suggest('lanturn', 5)).toContain('lantern')
  })
})
