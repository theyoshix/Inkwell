// @vitest-environment happy-dom
import { readFileSync } from 'node:fs'
import { Editor } from '@tiptap/react'
import { gunzipSync, strFromU8 } from 'fflate'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  globalThis.fetch = (() => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch
})

import { joinSeries, newSeries, splitSeries } from '@/domain/series'
import type { Language, LanguageSounds } from '@/domain/types'
import { buildContext } from '@/features/ai/context/buildContext'
import { CodexNames } from '@/features/editor/codexNamesExtension'
import { manuscriptSchema } from '@/features/editor/schema'
import { useProjectStore } from '@/features/project/projectStore'
import { createProjectFromTemplate } from '@/features/project/templates'
import { isExtraWord } from '@/features/spellcheck/spellStore'
import { readWordData } from '@/features/thesaurus/data'
import { usePrefsStore } from '@/ui'
import { COMMON_MEANINGS } from './commonMeanings'
import { isEnglishWord, sameMeaning } from './english'
import { languageNames } from './languageNames'
import { addLanguage, changeLanguage, languageNameProblem, lookUpWord, makeWords, meaningsOf, missingMeanings, newLanguage, parseShapes, parseSounds, SOUND_SETS, withWords, wordsExplained, wordsFor, wordUses } from './languages'

const data = readWordData(strFromU8(gunzipSync(new Uint8Array(readFileSync('src/assets/thesaurus/thesaurus.bin')))))

/** The same numbers each time. */
function seeded(seed = 7) {
  let n = seed
  return () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646
}
const marsh = (): Language => withWords(newLanguage('Marsh tongue', 'soft'), [{ word: 'velka', meaning: 'river, stream' }, { word: 'oru', meaning: 'black' }, { word: 'sathen', meaning: 'to drown' }])

describe('making words', () => {
  it('uses only the language’s sounds, in its shapes', () => {
    const s: LanguageSounds = { consonants: ['k', 'th'], vowels: ['a', 'i'], endings: ['n'], shapes: ['CVF'], syllables: [1, 2] }
    const words = makeWords(s, 12, { random: seeded() })
    expect(words).toHaveLength(12)
    expect(new Set(words).size).toBe(12)
    for (const w of words) expect(w).toMatch(/^((k|th)[ai]n){1,3}$/)
  })
  it('fills a whole dictionary from every set of sounds, with no English words', () => {
    const count = COMMON_MEANINGS.flatMap((g) => g.meanings).length
    for (const { sounds } of SOUND_SETS) {
      const words = makeWords(sounds, count, { refuse: (w) => isEnglishWord(w, data), random: seeded() })
      expect(words).toHaveLength(count)
      for (const w of words) expect(w.length >= 3 && w.length <= 16 && !/(.)\1\1|[aeiouy]{4}/.test(w) && !data.words.has(w)).toBe(true)
    }
  })
  it('stops when the sounds run out, and says nothing without a vowel', () => {
    const few: LanguageSounds = { consonants: ['k'], vowels: ['a'], endings: [], shapes: ['CV'], syllables: [1, 1] }
    expect(makeWords(few, 50)).toEqual(['kaka', 'kakaka', 'kakakaka', 'kakakakaka'])
    expect(makeWords({ ...few, vowels: [] }, 5)).toEqual([])
  })
  it('favors the first sounds', () => {
    const s: LanguageSounds = { consonants: ['k', 'l', 'm', 'n', 'p', 'r', 's', 't'], vowels: ['a'], endings: [], shapes: ['CV'], syllables: [3, 5] }
    const all = makeWords(s, 300, { random: seeded() }).join('')
    expect(all.split('k').length).toBeGreaterThan(all.split('t').length * 1.8)
  })
  it('reads sounds and shapes as typed', () => {
    expect(parseSounds(' t, kh  th,')).toEqual(['t', 'kh', 'th'])
    expect(parseShapes('cv CVF CC xv v')).toEqual(['CV', 'CVF', 'V'])
  })
})

describe('the dictionary', () => {
  it('has common meanings the thesaurus knows, each once', () => {
    const all = COMMON_MEANINGS.filter((g) => g.id !== 'speech').flatMap((g) => g.meanings)
    expect(new Set(all).size).toBe(all.length)
    expect(all.filter((m) => !data.words.has(meaningsOf(m)[0]))).toEqual([])
  })
  it('knows which are missing', () => {
    const missing = missingMeanings(marsh(), 'land')
    expect(missing).not.toContain('river')
    expect(missing).toContain('lake')
    expect(missingMeanings(marsh(), 'qualities')).not.toContain('black')
  })
  it('finds a word by meaning, exactly first, then by one that means the same', () => {
    const l = withWords(marsh(), [{ word: 'bramu', meaning: 'large' }])
    const same = (w: string) => sameMeaning(w, data)
    expect(wordsFor(l, 'the river', same).map((w) => w.word)).toEqual(['velka'])
    expect(wordsFor(l, 'big', same).map((w) => w.word)).toEqual(['bramu'])
    expect(wordsFor(l, 'big')).toEqual([])
    expect(wordsFor(l, '  ', same)).toEqual([])
  })
  it('says why a name won’t do', () => {
    const l = marsh()
    expect(languageNameProblem([l], ' marsh TONGUE ')).toContain('already')
    expect(languageNameProblem([l], 'Marsh tongue', l.id)).toBeNull()
    expect(languageNameProblem([], ' ')).toBeTruthy()
  })
})

describe('names', () => {
  it('put two words together with what they mean, and fill up with the sounds', () => {
    const l = withWords(marsh(), [{ word: 'aesh', meaning: 'marsh' }])
    const names = languageNames(l, 'place', 8, { refuse: (n) => n === 'Oruvelka', random: seeded() })
    expect(names).toHaveLength(8)
    expect(names.map((n) => n.name)).not.toContain('Oruvelka')
    expect(names).toContainEqual({ name: 'Oruaesh', note: 'black + marsh' })
    expect(names.every((n) => /^\p{Lu}/u.test(n.name))).toBe(true)
    expect(languageNames(newLanguage('X', 'harsh'), 'person', 5, { refuse: () => false })).toHaveLength(5)
  })
})

describe('in the book', () => {
  beforeEach(async () => {
    localStorage.clear()
    usePrefsStore.getState().set({ proseNames: 'hover' })
    await useProjectStore.getState().createProject(createProjectFromTemplate('sample', 'The Ember Lantern', 'Ana'), 'localStorage')
  })
  const add = (l: Language) => useProjectStore.getState().change((p) => addLanguage(p, l), { label: 'add a language' })

  it('counts and explains its words', () => {
    const langs = [marsh(), { ...marsh(), id: 'b', name: 'Old speech', words: [{ id: 'z', word: 'Velka', meaning: 'grief' }] }]
    const text = 'Velka! she cried. The velka ran oru; velkas are something else.'
    expect([...wordUses(langs, text)]).toEqual([['velka', 2], ['oru', 1]])
    expect(lookUpWord(langs, 'velka').map((f) => f.language.name)).toEqual(['Marsh tongue', 'Old speech'])
    expect(wordsExplained(langs, text)).toContain('velka (Marsh tongue: river, stream); Velka (Old speech: grief); oru')
    expect(wordsExplained(langs, 'Nothing here.')).toBe('')
    const ctx = { codex: [], chapterText: text, selection: '' }
    expect(buildContext({ ...ctx, languages: langs }).text).toContain('river, stream')
    expect(buildContext(ctx).text).not.toContain('river')
  })

  it('are marked in the prose, but a name is the name', () => {
    add(withWords(marsh(), [{ word: 'voss', meaning: 'ash' }]))
    const editor = new Editor({ extensions: [...manuscriptSchema, CodexNames], content: '<p>Voss saw the Velka.</p>' })
    expect([...editor.view.dom.querySelectorAll<HTMLElement>('.lang-word')].map((e) => [e.textContent, e.dataset.word])).toEqual([['Velka', 'velka']])
    expect(editor.view.dom.querySelector('.codex-name')?.textContent).toContain('Voss')
    editor.destroy()
  })

  it('are spelled right, undone in a step, and shared by a series', () => {
    expect(isExtraWord('velka')).toBe(false)
    const l = marsh()
    add(l)
    expect(isExtraWord('Velka')).toBe(true)
    const { project } = useProjectStore.getState()
    const { world, book } = splitSeries({ ...project, series: newSeries(project, 'The Cycle') })
    expect(world.languages).toEqual([l])
    expect(book).not.toHaveProperty('languages')
    expect(joinSeries(world, book).languages).toEqual([l])
    expect(changeLanguage(project, l.id, () => null).languages).toBeUndefined()
    useProjectStore.getState().undo()
    expect(useProjectStore.getState().project.languages).toBeUndefined()
  })
})
