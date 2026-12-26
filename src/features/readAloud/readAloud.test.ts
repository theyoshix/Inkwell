// @vitest-environment happy-dom
import { Editor } from '@tiptap/core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { editorBridge } from '@/features/editor/editorBridge'
import { manuscriptSchema } from '@/features/editor/schema'
import { usePrefsStore } from '@/ui'
import { ReadAloud, readingPlace } from './readAloudExtension'
import { useReadAloudStore } from './readAloudStore'
import { nextSentence, previousSentence, sentenceStart, splitSentences, wordAt } from './sentences'
import { bookLanguage, pickVoice, voiceLabel } from './voices'

const CONTENT = '<p>Rain fell. Mr. Voss ran!</p><p>***</p><p>Mira waited.</p>'
let editor: Editor
const open = (content = CONTENT) => {
  editor = new Editor({ extensions: [...manuscriptSchema, ReadAloud], content })
  editorBridge.register(editor)
}
afterEach(() => {
  editorBridge.register(null)
  editor?.destroy()
})

describe('sentences', () => {
  it('splits a paragraph, but not after a title', () => {
    const text = 'Rain fell. Mr. Voss ran! “Go,” she said.'
    expect(splitSentences(text).map((s) => text.slice(s.from, s.to).trim())).toEqual(['Rain fell.', 'Mr. Voss ran!', '“Go,” she said.'])
  })

  it('finds the next one with something to say, across paragraphs', () => {
    open()
    const { doc } = editor.state
    const said: string[] = []
    for (let s = nextSentence(doc, 0); s; s = nextSentence(doc, s.to)) {
      expect(doc.textBetween(s.from, s.to)).toBe(s.text)
      said.push(s.text)
    }
    expect(said).toEqual(['Rain fell.', 'Mr. Voss ran!', 'Mira waited.'])
  })

  it('reads part of a sentence at the edges of a selection', () => {
    open()
    const { doc } = editor.state
    expect(nextSentence(doc, 6, 9)?.text).toBe('fel')
    expect(nextSentence(doc, 9, 9)).toBeNull()
  })

  it('goes to the start of the sentence at a position, and to the one before', () => {
    open()
    const { doc } = editor.state
    const second = nextSentence(doc, 11)!
    expect(sentenceStart(doc, second.from + 5)).toBe(second.from)
    expect(previousSentence(doc, second.from)?.text).toBe('Rain fell.')
    expect(previousSentence(doc, 1)).toBeNull()
  })

  it('finds a word whole', () => {
    expect(wordAt("She didn't go", 4)).toEqual({ from: 4, to: 10 })
  })
})

describe('voices', () => {
  const voice = (name: string, lang: string, isDefault = false) => ({ voiceURI: name, name, lang, localService: true, default: isDefault })
  const list = [voice('David', 'en-US', true), voice('Zira', 'en-US'), voice('Hazel', 'en-GB'), voice('Hedda', 'de-DE')]

  it("takes the writer's voice when it speaks the book's language, or one that does", () => {
    expect(pickVoice(list, 'Zira', 'en-GB')?.name).toBe('Zira')
    expect(pickVoice(list, '', 'en-GB')?.name).toBe('Hazel')
    expect(pickVoice(list, 'Zira', 'de')?.name).toBe('Hedda')
    expect(pickVoice(list, '', 'fr')?.name).toBe('David')
    expect(pickVoice([], 'Zira', 'en-US')).toBeUndefined()
  })

  it("knows the book's language from its house style", () => {
    expect(bookLanguage(undefined)).toBe('en-US')
    expect(bookLanguage({ spelling: 'uk' })).toBe('en-GB')
    expect(bookLanguage({ language: 'pt-BR' })).toBe('pt-BR')
    expect(bookLanguage({ language: 'own:de_DE_frami' })).toBe('de-DE')
  })

  it('shortens the names', () => {
    const zira = voice('Microsoft Zira - English (United States)', 'en-US')
    expect(voiceLabel(zira, [zira])).toBe('Zira')
    expect(voiceLabel(zira, [zira, ...list])).toBe('Zira (en-US)')
  })
})

describe('reading', () => {
  type Said = { text: string; rate: number; voice?: { name: string }; onstart?: () => void; onend?: () => void; onboundary?: (e: unknown) => void }
  let said: Said[] = []
  const say = () => said.at(-1)!
  const finish = () => {
    say().onstart?.()
    say().onend?.()
  }
  const local = { voiceURI: 'z', name: 'Zira', lang: 'en-US', localService: true, default: true }
  const online = { voiceURI: 'o', name: 'Online', lang: 'en-US', localService: false, default: true }

  beforeEach(() => {
    said = []
    vi.stubGlobal('speechSynthesis', { getVoices: () => [online, local], speak: (u: Said) => said.push(u), cancel: () => {} })
    vi.stubGlobal('SpeechSynthesisUtterance', class { text: string; constructor(text: string) { this.text = text } })
    open()
  })
  afterEach(() => vi.unstubAllGlobals())
  const store = () => useReadAloudStore.getState()
  const marked = () => {
    const at = readingPlace(editor.state)
    return at && editor.state.doc.textBetween(at.sentence.from, at.sentence.to)
  }

  it('reads to the end of the chapter with a voice on this computer, then stops', async () => {
    await store().play(0)
    expect(say().voice?.name).toBe('Zira')
    expect(marked()).toBe('Rain fell.')
    finish()
    finish()
    expect(marked()).toBe('Mira waited.')
    finish()
    expect(said.map((u) => u.text)).toEqual(['Rain fell.', 'Mr. Voss ran!', 'Mira waited.'])
    expect(store().status).toBe('idle')
    expect(marked()).toBeNull()
  })

  it('never uses an online voice', async () => {
    vi.stubGlobal('speechSynthesis', { getVoices: () => [online], speak: (u: Said) => said.push(u), cancel: () => {} })
    await Promise.race([store().play(0), new Promise((r) => setTimeout(r, 20))])
    expect(said).toHaveLength(0)
    expect(store().status).toBe('idle')
  })

  it('reads just the selection', async () => {
    editor.commands.setTextSelection({ from: 1, to: 11 })
    await store().start()
    finish()
    expect(said.map((u) => u.text)).toEqual(['Rain fell.'])
    expect(store().status).toBe('idle')
  })

  it('pauses at the word, and ignores what the voice still reports', async () => {
    await store().play(0)
    say().onboundary?.({ name: 'word', charIndex: 5 })
    store().pause()
    say().onend?.()
    expect(said).toHaveLength(1)
    store().resume()
    expect(say().text).toBe('fell.')
  })

  it('reads what was typed ahead of it, from the right place after an edit above', async () => {
    await store().play(12)
    expect(marked()).toBe('Mr. Voss ran!')
    editor.commands.insertContentAt(1, 'Cold ')
    expect(marked()).toBe('Mr. Voss ran!')
    editor.commands.insertContentAt(editor.state.doc.content.size - 1, ' Alone.')
    finish()
    finish()
    expect(say().text).toBe('Alone.')
  })

  it('stops, rather than rushing on, when the voice never began', async () => {
    await store().play(0)
    say().onend?.()
    expect(said).toHaveLength(1)
    expect(store().status).toBe('idle')
  })

  it('skips by sentence, and changes speed from where it is', async () => {
    await store().play(0)
    store().skip(1)
    expect(say().text).toBe('Mr. Voss ran!')
    store().skip(-1)
    expect(say().text).toBe('Rain fell.')
    store().setRate(1.5)
    expect(say()).toMatchObject({ text: 'Rain fell.', rate: 1.5 })
    usePrefsStore.getState().set({ readAloudRate: 1 })
  })

  it('stops when the chapter closes', async () => {
    await store().play(0)
    editorBridge.register(null)
    expect(store().status).toBe('idle')
  })
})
