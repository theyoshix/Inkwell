import { describe, expect, it } from 'vitest'
import type { Project } from '@/domain/types'
import { addPreference, cleanPreference, removePreference, setHouseStyle, spellLanguage, splitSpellings, styleRules } from './houseStyle'

const project = (extra: Partial<Project> = {}): Project => ({
  formatVersion: 2, id: 'p', title: 'The Ember Lantern', author: '',
  chapterOrder: [], chapters: {}, codex: {}, relationships: [], canvas: { positions: {} }, ...extra,
})

describe('house style', () => {
  it('picks the dictionary from the spelling, American by default', () => {
    expect(spellLanguage(project())).toBe('en-US')
    expect(spellLanguage(project({ houseStyle: { spelling: 'uk' } }))).toBe('en-GB')
  })

  it('picks another language’s dictionary, treating anything unknown as English', () => {
    expect(spellLanguage(project({ houseStyle: { language: 'fr', spelling: 'uk' } }))).toBe('fr')
    expect(spellLanguage(project({ houseStyle: { language: 'own:de_DE_frami' } }))).toBe('own:de_DE_frami')
    expect(spellLanguage(project({ houseStyle: { language: 'en-GB' } }))).toBe('en-US')
    expect(spellLanguage(project({ houseStyle: { language: 'klingon', spelling: 'uk' } }))).toBe('en-GB')
    expect(spellLanguage(project({ houseStyle: { language: 'own:' } }))).toBe('en-US')
  })

  it('tells the model the book’s language, without English spelling or comma rules', () => {
    expect(styleRules({ language: 'own:de_DE', spelling: 'uk', oxfordComma: true, prefer: [{ use: 'Foto', not: ['Photo'] }] })).toEqual([
      'The book is written in German (Germany). Keep to German (Germany) and judge spelling, grammar and punctuation by its rules.',
      'Preferred spellings: Foto (not Photo).',
    ])
  })

  it('removes empty fields, and the whole style once nothing is set', () => {
    const p = setHouseStyle(project(), { spelling: 'uk', oxfordComma: false })
    expect(p.houseStyle).toEqual({ spelling: 'uk', oxfordComma: false })
    const q = setHouseStyle(p, { spelling: undefined, prefer: [] })
    expect(q.houseStyle).toEqual({ oxfordComma: false })
    expect('houseStyle' in setHouseStyle(q, { oxfordComma: undefined })).toBe(false)
  })

  it('tidies preferred spellings and merges into one already there', () => {
    expect(splitSpellings('gray, grey-ish; ,')).toEqual(['gray', 'grey-ish'])
    expect(cleanPreference('  grey ', ['gray', ' Grey', 'gray', ''])).toEqual({ use: 'grey', not: ['gray'] })
    expect(cleanPreference('grey', ['GREY'])).toBeNull()
    expect(cleanPreference(' ', ['gray'])).toBeNull()
    let p = addPreference(project(), 'grey', ['gray'])
    p = addPreference(p, 'Grey', ['graye', 'gray'])
    p = addPreference(p, 'OK', ['okay'])
    expect(p.houseStyle?.prefer).toEqual([{ use: 'grey', not: ['gray', 'graye'] }, { use: 'OK', not: ['okay'] }])
    expect(addPreference(p, 'nothing', [])).toBe(p)
    p = removePreference(p, 'grey')
    expect(p.houseStyle?.prefer).toEqual([{ use: 'OK', not: ['okay'] }])
    expect(removePreference(p, 'missing')).toBe(p)
    expect(removePreference(p, 'OK').houseStyle).toBeUndefined()
  })

  it('writes rules for the model only for what is set', () => {
    expect(styleRules(undefined)).toEqual([])
    expect(styleRules({ oxfordComma: true })).toEqual(['Use the serial (Oxford) comma before "and" or "or" ending a list of three or more: "red, white, and blue".'])
    const rules = styleRules({ spelling: 'uk', oxfordComma: false, prefer: [{ use: 'grey', not: ['gray'] }, { use: 'OK', not: ['okay', 'O.K.'] }] })
    expect(rules).toHaveLength(3)
    expect(rules[0]).toMatch(/^Spelling: British English/)
    expect(rules[1]).toMatch(/^No serial \(Oxford\) comma/)
    expect(rules[2]).toBe('Preferred spellings: grey (not gray); OK (not okay, O.K.).')
  })
})
