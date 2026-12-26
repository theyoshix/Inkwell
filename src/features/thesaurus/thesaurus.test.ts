import { readFileSync } from 'node:fs'
import { getSchema } from '@tiptap/core'
import { EditorState, TextSelection } from '@tiptap/pm/state'
import StarterKit from '@tiptap/starter-kit'
import { gunzipSync, strFromU8 } from 'fflate'
import { describe, expect, it } from 'vitest'
import { askWordMessages, parseWordPicks } from './askWord'
import { meaningAt, readWordData } from './data'
import { fitWord, replaceSpot, spotAt } from './spot'
import { lookUp } from './thesaurus'
import { inflect, readingsOf, vowelSound, type WordForm } from './wordForms'

// The file that ships, so a rebuilt one is checked too.
const data = readWordData(strFromU8(gunzipSync(new Uint8Array(readFileSync('src/assets/thesaurus/thesaurus.bin')))))
const texts = (list: { text: string }[]) => list.map((s) => s.text)

describe('the data', () => {
  it('carries its licence', () => {
    expect(data.licence).toContain('Open English Wordnet')
    expect(data.licence).toContain('Princeton University')
    expect(data.licence).toContain('CC-BY 4.0')
  })

  it('has every meaning a word points at, and no slurs', () => {
    for (const ids of data.words.values()) for (const id of ids) expect(data.meanings[id]).toBeTruthy()
    for (const w of ['nigger', 'faggot', 'kike', 'chinaman', 'retard']) expect(data.words.has(w)).toBe(false)
    expect(data.words.get('pansy')!.every((n) => /plant|flower/.test(meaningAt(data, n).definition))).toBe(true)
  })
})

describe('forms', () => {
  const verb = (w: string, spelling?: 'us' | 'uk') => (['s', 'past', 'participle', 'ing'] as WordForm[]).map((f) => inflect(data, w, 'v', f, spelling)).join(' ')

  it('puts verbs in the form the sentence needs', () => {
    expect(verb('stroll')).toBe('strolls strolled strolled strolling')
    expect(verb('go')).toBe('goes went gone going')
    expect(verb('run')).toBe('runs ran run running')
    expect(verb('take')).toBe('takes took taken taking')
    expect(verb('cut')).toBe('cuts cut cut cutting')
    expect(verb('win')).toBe('wins won won winning')
    expect(verb('burn')).toBe('burns burned burned burning')
    expect(verb('quiz')).toBe('quizzes quizzed quizzed quizzing')
    expect(verb('flee')).toBe('flees fled fled fleeing')
    expect(verb('show')).toBe('shows showed shown showing')
    expect(verb('walk about')).toBe('walks about walked about walked about walking about')
  })

  it('doubles the l only in British spelling, except where both do', () => {
    expect(verb('travel')).toBe('travels traveled traveled traveling')
    expect(verb('travel', 'uk')).toBe('travels travelled travelled travelling')
    expect(verb('compel')).toBe('compels compelled compelled compelling')
    expect(verb('reveal')).toBe('reveals revealed revealed revealing')
  })

  it('puts nouns in the plural and adjectives in degrees', () => {
    expect(['child', 'wolf', 'woman', 'human', 'sheep', 'hero', 'photo', 'city', 'church'].map((n) => inflect(data, n, 'n', 'plural'))).toEqual(['children', 'wolves', 'women', 'humans', 'sheep', 'heroes', 'photos', 'cities', 'churches'])
    expect(['big', 'good', 'gloomy', 'far', 'strange', 'elated'].map((a) => inflect(data, a, 'a', 'more'))).toEqual(['bigger', 'better', 'gloomier', 'farther', 'stranger', 'more elated'])
  })

  it('finds the word behind the one on the page, likeliest first', () => {
    const first = (word: string, before = '', after = '') => {
      const r = readingsOf(data, word, before, after)[0]
      return r && `${r.word} ${r.pos} ${r.form}`
    }
    expect(first('walked', 'She ')).toBe('walk v past')
    expect(first('walked', 'She had never ')).toBe('walk v participle')
    expect(first('stopped')).toBe('stop v past')
    expect(first('said', 'he ')).toBe('say v past')
    expect(first('left', 'she ')).toBe('leave v past')
    expect(first('eyes', 'her ')).toBe('eye n plural')
    expect(first('happier', 'was ')).toBe('happy a more')
    expect(first('walk', 'to ')).toBe('walk v base')
    expect(first('walk', 'a ', '.')).toBe('walk n base')
    expect(first('dark', 'the ', ' house')).toBe('dark a base')
    expect(first('dark', 'the ', ' of the house')).toBe('dark n base')
    expect(first('Darkness')).toBe('darkness n base')
    expect(first('gave up', 'she ')).toBe('give up v past')
    expect(first('street lamps')).toBe('street lamp n plural')
    expect(first('more elated')).toBe('elated a more')
    expect(readingsOf(data, 'Hollowmere')).toEqual([])
  })

  it('knows which words take "an"', () => {
    expect(['elated', 'hour', 'honest', 'unhappy'].every(vowelSound)).toBe(true)
    expect(['glad', 'unique', 'useful', 'European', 'one-eyed', 'house'].some(vowelSound)).toBe(false)
  })
})

describe('looking up', () => {
  it('groups words by meaning, in the word’s own form', () => {
    const walked = lookUp(data, 'walked', { before: 'She ' })[0]
    expect(walked.pos).toBe('v')
    expect(texts(walked.exact)).toEqual(expect.arrayContaining(['strolled', 'marched', 'trudged']))
    const happy = lookUp(data, 'happy')
    expect(texts(happy[0].close)).toContain('elated')
    expect(texts(happy[0].opposites)).toEqual(['unhappy'])
    expect(lookUp(data, 'said', { before: 'he ' })[0].pos).toBe('v')
    // Little else for this one, so its siblings are given.
    const whispered = lookUp(data, 'whispered', { before: 'She ' })[0]
    expect(texts(whispered.related)).toContain('murmured')
    expect(whispered.related.length).toBeLessThanOrEqual(20)
    expect(walked.related).toEqual([])
    expect(lookUp(data, 'ribs').every((s) => s.pos === 'v' || !s.related.length)).toBe(true)
  })

  it('keeps to the book’s spelling, and never repeats the word itself', () => {
    const us = lookUp(data, 'colour', {}, 'us').flatMap((s) => texts([...s.same, ...s.exact]))
    expect(us.some((w) => /colour/.test(w))).toBe(false)
    expect(lookUp(data, 'color', {}, 'uk').flatMap((s) => texts([...s.same, ...s.exact])).some((w) => /(?<!techni)color\b/.test(w))).toBe(false)
    expect(lookUp(data, 'walk').flatMap((s) => texts([...s.same, ...s.exact]))).not.toContain('walk')
  })

  it('has nothing to say about names and nonsense', () => {
    expect(lookUp(data, 'Hollowmere')).toEqual([])
    expect(lookUp(data, '')).toEqual([])
  })
})

const schema = getSchema([StarterKit])
const stateOf = (text: string, from?: number, to = from) => {
  const doc = schema.nodeFromJSON({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] })
  const state = EditorState.create({ doc })
  return from === undefined ? state : state.apply(state.tr.setSelection(TextSelection.create(doc, from, to)))
}

describe('the word on the page', () => {
  it('is the one at the cursor, or a short selected phrase', () => {
    const text = 'It rained. She gave up the ghost.'
    expect(spotAt(stateOf(text), 14)).toMatchObject({ word: 'She', before: '', after: ' gave up the ghost.' })
    expect(spotAt(stateOf(text, 16, 24))).toMatchObject({ word: 'gave up', before: 'She ', after: ' the ghost.' })
    expect(spotAt(stateOf('   '), 2)).toBeNull()
  })

  it('keeps its capitals and possessive, and puts "a" or "an" right', () => {
    expect(fitWord({ before: '', word: 'Walked' }, 'strolled').word).toBe('Strolled')
    expect(fitWord({ before: 'the ', word: 'child’s' }, 'youngster').word).toBe('youngster’s')
    expect(fitWord({ before: 'He was a ', word: 'happy' }, 'elated')).toEqual({ before: 'He was an ', word: 'elated' })
    expect(fitWord({ before: 'An ', word: 'odd' }, 'strange')).toEqual({ before: 'A ', word: 'strange' })
    expect(fitWord({ before: 'He was a ', word: 'happy' }, 'glad').before).toBe('He was a ')
  })

  it('is replaced in one step, and only if it’s still there', () => {
    const state = stateOf('He was a happy man.')
    const spot = spotAt(state, 12)!
    expect(state.apply(replaceSpot(state, spot, 'elated')!).doc.textContent).toBe('He was an elated man.')
    expect(state.apply(replaceSpot(state, spot, 'glad')!).doc.textContent).toBe('He was a glad man.')
    expect(replaceSpot(stateOf('He was a sad man, once.'), spot, 'glad')).toBeNull()
    expect(replaceSpot(stateOf('He'), spot, 'glad')).toBeNull()
  })
})

describe('asking the companion', () => {
  const senses = lookUp(data, 'walked', { before: 'She ' })
  const place = { before: 'She ', word: 'walked', after: ' home.', style: ['Spelling: British English.'], speaker: { name: 'Mira', about: 'A salt monk. Voice: clipped' } }

  it('gives her the sentence, the speaker, the house style and the words', () => {
    const [, user] = askWordMessages(place, senses)
    expect(user.content).toContain('She [[walked]] home.')
    expect(user.content).toContain('Spoken by Mira')
    expect(user.content).toContain('Voice: clipped')
    expect(user.content).toContain('British English')
    expect(user.content).toContain('strolled')
  })

  it('takes only words from the list, or the one that’s there', () => {
    const reply = '```json\n[{"word":"Strolled","why":"Slower."},{"word":"yeeted","why":"No."},{"word":"walked","why":"Plain."},{"word":"strolled"}]\n```'
    expect(parseWordPicks(reply, 'walked', senses)).toEqual([
      { text: 'strolled', why: 'Slower.', keep: false },
      { text: 'walked', why: 'Plain.', keep: true },
    ])
    expect(() => parseWordPicks('Sorry, no.', 'walked', senses)).toThrow()
  })
})
