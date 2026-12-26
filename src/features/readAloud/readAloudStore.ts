/**
 * Reading the chapter aloud with a voice on this computer: from a selection,
 * the caret or a spot in the page, a sentence at a time (sentences.ts).
 * Pausing stops the voice and remembers the word, so it carries on from there
 * even with another voice or speed.
 */
import type { Editor } from '@tiptap/react'
import { create } from 'zustand'
import { editorBridge } from '@/features/editor/editorBridge'
import { useProjectStore } from '@/features/project/projectStore'
import { showMessage, systemReducesMotion, usePrefsStore } from '@/ui'
import { readingPlace, setReadingPlace } from './readAloudExtension'
import { nextSentence, previousSentence, sentenceStart, wordAt } from './sentences'
import { bookLanguage, localVoices, pickVoice } from './voices'

interface ReadAloudState {
  status: 'idle' | 'playing' | 'paused'
  /** The voices on this computer, once asked for. */
  voices: SpeechSynthesisVoice[]
  /** Read the selection, or from the sentence at the caret to the chapter's end. */
  start: () => Promise<void>
  /** Read a stretch of the open chapter; to its end without `until`. */
  play: (from: number, until?: number | null) => Promise<void>
  pause: () => void
  resume: () => void
  stop: () => void
  /** Start, pause or carry on: what the shortcut does. */
  toggle: () => void
  /** Jump a sentence back or on. */
  skip: (direction: -1 | 1) => void
  setVoice: (voiceURI: string) => void
  setRate: (rate: number) => void
}

/** Wait before looking again when text is being composed: marks drawn then would break it. */
const COMPOSING_RETRY_MS = 250

// The page being read. Kept outside the store: nothing on screen shows them.
let editor: Editor | null = null
// Changes whenever the voice is sent somewhere else, so events from what it was saying before are ignored.
let turn = 0
// Held on to while it speaks: Chromium can drop an utterance nobody refers to, and never say it ended.
let speaking: SpeechSynthesisUtterance | null = null

/** Stop the voice, and ignore anything more it reports. */
function hush(): void {
  turn++
  speaking = null
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
}

/** Whether a position is on screen, and the box it scrolls in. */
function onScreen(ed: Editor, pos: number) {
  const scroller = ed.view.dom.closest<HTMLElement>('.write-page')
  if (!scroller) return null
  const box = scroller.getBoundingClientRect()
  const line = ed.view.coordsAtPos(pos)
  return { scroller, box, line, visible: line.bottom > box.top && line.bottom < box.top + box.height * 0.85 }
}

/** Mark a sentence, scrolling along unless the writer has scrolled away from the one before. */
function moveTo(ed: Editor, sentence: { from: number; to: number }, until: number | null): void {
  const before = readingPlace(ed.state)
  const followed = !before || onScreen(ed, before.sentence.from)?.visible !== false
  setReadingPlace(ed, { sentence: { from: sentence.from, to: sentence.to }, word: null, until })
  const now = onScreen(ed, sentence.from)
  if (!now || now.visible || !followed) return
  now.scroller.scrollBy({ top: now.line.top - (now.box.top + now.box.height / 3), behavior: systemReducesMotion() ? 'auto' : 'smooth' })
}

/** Reading aloud: what it's doing, and its controls. */
export const useReadAloudStore = create<ReadAloudState>()((set, get) => {
  /** Say the next sentence from a position, and the ones after it. */
  const speakFrom = (from: number, until: number | null) => {
    hush()
    const mine = turn
    const ed = editor
    if (!ed || ed.isDestroyed) return get().stop()
    if (ed.view.composing) {
      setTimeout(() => mine === turn && speakFrom(from, until), COMPOSING_RETRY_MS)
      return
    }
    const sentence = nextSentence(ed.state.doc, from, until ?? undefined)
    if (!sentence) return get().stop()
    moveTo(ed, sentence, until)

    const prefs = usePrefsStore.getState()
    const utterance = new SpeechSynthesisUtterance(sentence.text)
    const voice = pickVoice(get().voices, prefs.readAloudVoice, bookLanguage(useProjectStore.getState().project.houseStyle))
    // Never without one: left to itself the webview could pick an online voice.
    if (!voice) return get().stop()
    utterance.voice = voice
    utterance.lang = voice.lang
    utterance.rate = prefs.readAloudRate
    let started = false
    utterance.onstart = () => (started = true)
    utterance.onboundary = (e) => {
      started = true
      if (mine !== turn || ed.isDestroyed || ed.view.composing || (e.name && e.name !== 'word')) return
      const place = readingPlace(ed.state)
      // Edited since it began: its words aren't where the voice thinks they are.
      if (!place || ed.state.doc.textBetween(place.sentence.from, place.sentence.to, undefined, ' ') !== sentence.text) return
      const word = wordAt(sentence.text, e.charIndex)
      setReadingPlace(ed, { ...place, word: { from: place.sentence.from + word.from, to: place.sentence.from + word.to } })
    }
    const failed = () => {
      get().stop()
      void showMessage({ title: 'The voice stopped', message: `“${voice.name}” couldn't read this. Try again, or choose another voice.` })
    }
    utterance.onerror = () => mine === turn && failed()
    utterance.onend = () => {
      if (mine !== turn) return
      // Over without having begun: nothing was said, and the rest of the chapter would rush by the same way.
      if (!started) return failed()
      const place = ed.isDestroyed ? null : readingPlace(ed.state)
      if (!place) return get().stop()
      speakFrom(place.sentence.to, place.until)
    }
    speaking = utterance
    speechSynthesis.speak(speaking)
  }

  /** Carry on from the word it had got to, after a change of voice or speed. */
  const again = () => {
    const place = editor && !editor.isDestroyed && readingPlace(editor.state)
    if (get().status === 'playing' && place) speakFrom((place.word ?? place.sentence).from, place.until)
  }

  return {
    status: 'idle',
    voices: [],

    start: async () => {
      const ed = editorBridge.get()
      if (!ed) return
      const { from, to, empty } = ed.state.selection
      if (!empty) return get().play(from, to)
      const at = sentenceStart(ed.state.doc, from)
      // With the caret after the last sentence, from the top.
      await get().play(nextSentence(ed.state.doc, at) ? at : 0)
    },

    play: async (from, until = null) => {
      const ed = editorBridge.get()
      if (!ed) return
      get().stop()
      const mine = turn
      const voices = await localVoices()
      // Something else was started, or the chapter closed, while the list was coming.
      if (mine !== turn || ed.isDestroyed || editorBridge.get() !== ed) return
      set({ voices })
      if (!voices.length) {
        void showMessage({
          title: 'No voices on this computer',
          message: 'Reading aloud uses your system’s own voices, so your words stay here, and there are none Inkwell can use. On Windows you can add some in Settings → Time & language → Speech.',
        })
        return
      }
      if (!nextSentence(ed.state.doc, from, until ?? undefined)) return
      editor = ed
      set({ status: 'playing' })
      speakFrom(from, until)
    },

    pause: () => {
      if (get().status !== 'playing') return
      hush()
      set({ status: 'paused' })
    },

    resume: () => {
      if (get().status !== 'paused') return
      set({ status: 'playing' })
      again()
    },

    stop: () => {
      hush()
      if (editor && !editor.isDestroyed && readingPlace(editor.state)) setReadingPlace(editor, null)
      editor = null
      if (get().status !== 'idle') set({ status: 'idle' })
    },

    toggle: () => {
      const { status, pause, resume, start } = get()
      if (status === 'playing') pause()
      else if (status === 'paused') resume()
      else void start()
    },

    skip: (direction) => {
      const place = editor && !editor.isDestroyed ? readingPlace(editor.state) : null
      if (!editor || !place) return
      const { doc } = editor.state
      const target = direction === 1 ? nextSentence(doc, place.sentence.to, place.until ?? undefined) : (previousSentence(doc, place.sentence.from) ?? nextSentence(doc, 0))
      if (!target) return get().stop()
      if (get().status === 'playing') speakFrom(target.from, place.until)
      else moveTo(editor, target, place.until)
    },

    setVoice: (readAloudVoice) => {
      usePrefsStore.getState().set({ readAloudVoice })
      again()
    },

    setRate: (readAloudRate) => {
      usePrefsStore.getState().set({ readAloudRate })
      again()
    },
  }
})

// Another chapter, or none: the page being read is gone.
editorBridge.subscribe((next) => {
  if (next !== editor) useReadAloudStore.getState().stop()
})
// A reload doesn't quiet the system's voice by itself.
if (typeof window !== 'undefined') window.addEventListener('pagehide', hush)
