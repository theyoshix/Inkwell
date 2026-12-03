import { strToU8, zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { affEncoding, decoderLabel, dictionariesInPackage, dictionaryId, readDictionaryPair } from './dictionaryFiles'
import { createSpellCore } from './engine/hunspellCore'
import { languageName, localeOf, ownDictionaryName } from './languages'

/** Latin-1 bytes for text whose characters are all below U+0100. */
const latin1 = (text: string) => Uint8Array.from([...text].map((c) => c.charCodeAt(0)))

describe('added dictionaries', () => {
  it('are named from their file names', () => {
    expect(dictionaryId('dicts/de_DE_frami.aff')).toBe('de_DE_frami')
    expect(dictionaryId('my words!.dic')).toBe('my_words_')
    expect(localeOf('de_DE_frami')).toBe('de-DE')
    expect(localeOf('nb_NO')).toBe('nb-NO')
    expect(localeOf('eo')).toBe('eo')
    expect(localeOf('my_words')).toBeNull()
    expect(ownDictionaryName('it_IT')).toBe('Italian (Italy)')
    expect(ownDictionaryName('my_words')).toBe('my_words')
    expect(languageName('pt-BR')).toBe('Portuguese (Brazil)')
    expect(languageName('own:de_CH')).toBe('German (Switzerland)')
  })

  it('read the encoding from the affix file', () => {
    expect(affEncoding(strToU8('# comment\nSET UTF-8\nTRY abc'))).toBe('UTF-8')
    expect(affEncoding(strToU8('TRY abc'))).toBe('ISO8859-1')
    expect(['ISO8859-15', 'iso-8859-2', 'microsoft-cp1251', 'KOI8-R', 'TIS620'].map(decoderLabel)).toEqual(['iso-8859-15', 'iso-8859-2', 'windows-1251', 'koi8-r', 'tis-620'])
  })

  it('in another encoding become UTF-8, flags and all, and still work', async () => {
    // A Latin-1 dictionary whose suffix flag is itself an accented letter.
    const aff = latin1('SET ISO8859-1\nSFX é Y 1\nSFX é 0 s .\n')
    const dic = latin1('2\ncafé/é\nnaïve\n')
    const read = readDictionaryPair('fr_TEST.aff', aff, dic)
    expect(read).toMatchObject({ id: 'fr_TEST', name: 'fr_TEST' })
    expect(read.aff.startsWith('SET UTF-8\nFLAG UTF-8\nSFX é')).toBe(true)
    const core = await createSpellCore(read.aff, read.dic)
    try {
      expect(['café', 'cafés', 'naïve'].every((w) => core.correct(w))).toBe(true)
      expect(core.correct('naïves')).toBe(false)
    } finally {
      core.dispose()
    }
  })

  it('come out of extensions, leaving hyphenation and thesaurus files', () => {
    const aff = strToU8('SET UTF-8\n')
    const dic = strToU8('1\nHaus\n')
    const oxt = zipSync({
      'de_DE_frami/de_DE_frami.aff': aff,
      'de_DE_frami/de_DE_frami.dic': dic,
      'de_AT_frami/de_AT_frami.aff': aff,
      'de_AT_frami/de_AT_frami.dic': dic,
      'hyph_de_DE.dic': strToU8('ISO8859-1\n'),
      'description.xml': strToU8('<description/>'),
    })
    expect(dictionariesInPackage('dict-de.oxt', oxt).map((d) => [d.id, d.name])).toEqual([
      ['de_AT_frami', 'German (Austria)'],
      ['de_DE_frami', 'German (Germany)'],
    ])
  })

  it('that can’t be read say why', () => {
    expect(() => dictionariesInPackage('notes.zip', strToU8('not a zip'))).toThrow('“notes.zip” isn’t an extension or zip Inkwell can read.')
    expect(() => dictionariesInPackage('hyph.oxt', zipSync({ 'hyph_de.dic': strToU8('x') }))).toThrow('No spelling dictionary in “hyph.oxt”.')
    expect(() => readDictionaryPair('de.aff', strToU8('SET UTF-8\n'), strToU8('Haus\n'))).toThrow('“de.dic” isn’t a Hunspell word list.')
    expect(() => readDictionaryPair('hi.aff', strToU8('SET ISCII-DEVANAGARI\n'), strToU8('1\nx\n'))).toThrow('The dictionary is in an encoding Inkwell can’t read (ISCII-DEVANAGARI).')
  })
})
