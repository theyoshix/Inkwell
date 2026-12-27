/**
 * TipTap extension: spellcheck as you type, drawn as themed squiggles.
 *
 * How it works:
 *   1. After a short pause in typing, every paragraph is split into words
 *      (cheap: a few thousand words take about a millisecond).
 *   2. Words not yet in the shared result cache are sent to the spell worker
 *      in one batch, with the book's dictionary (its language, and for English
 *      American or British spelling, from its house style). Answers are cached
 *      per dictionary for the whole session, so each distinct word is checked
 *      once; an added dictionary's are dropped when the writer adds or removes one.
 *   3. Misspelled words that aren't on an extra list (codex, project/personal
 *      dictionary, ignored) become inline decorations with class `spell-error`.
 *      Between checks, decorations are mapped through edits so they follow the text.
 *
 * The word being typed is never flagged until the cursor leaves it.
 */
import { Extension } from '@tiptap/react'
import type { Node as PMNode } from '@tiptap/pm/model'
import { Plugin, PluginKey, type EditorState } from '@tiptap/pm/state'
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view'
import { useProjectStore } from '@/features/project/projectStore'
import { spellLanguage } from '@/features/style/houseStyle'
import { useDictionariesStore } from './dictionariesStore'
import type { SpellLanguage } from './engine/types'
import { spellChecker } from './engine/workerChecker'
import { isExtraWord, useSpellStore } from './spellStore'
import { normalizeWord, shouldCheck, tokenize } from './tokenize'

/** What a squiggle remembers about its word (read by the right-click menu). */
export interface SpellDecorationSpec {
  word: string
}

/** Plugin key, for reading the current squiggles from outside the plugin. */
export const spellcheckKey = new PluginKey<DecorationSet>('spellcheck')

/** Pause after the last keystroke before checking. */
const TYPING_PAUSE_MS = 350

/** Session-wide caches, one per dictionary: normalized word -> spelled correctly? Shared by all chapters. */
const caches = new Map<SpellLanguage, Map<string, boolean>>()
function resultsFor(lang: SpellLanguage): Map<string, boolean> {
  let cache = caches.get(lang)
  if (!cache) caches.set(lang, (cache = new Map()))
  return cache
}

/** A word with its absolute position in the document. */
interface DocWord {
  word: string
  key: string
  from: number
  to: number
}

/** All checkable words in the document with document positions. */
function collectWords(doc: PMNode): DocWord[] {
  const out: DocWord[] = []
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true
    // Leaf inline nodes (hard breaks) become one placeholder character, so
    // string offsets line up 1:1 with document positions inside the block.
    const text = node.textBetween(0, node.content.size, undefined, '￼')
    for (const t of tokenize(text)) {
      if (!shouldCheck(t.word)) continue
      out.push({ word: t.word, key: normalizeWord(t.word), from: pos + 1 + t.from, to: pos + 1 + t.to })
    }
    return false
  })
  return out
}

/** Squiggles for every known-misspelled word, except the one at `skipPos`. */
function buildDecorations(state: EditorState, words: DocWord[], skipPos: number | null, results: Map<string, boolean>): DecorationSet {
  const decos: Decoration[] = []
  for (const w of words) {
    if (results.get(w.key) !== false) continue
    if (skipPos !== null && skipPos >= w.from && skipPos <= w.to) continue
    if (isExtraWord(w.key)) continue
    decos.push(Decoration.inline(w.from, w.to, { class: 'spell-error' }, { word: w.word } satisfies SpellDecorationSpec))
  }
  return DecorationSet.create(state.doc, decos)
}

/** Runs checks for one editor view and pushes new decorations into it. */
class SpellView {
  private timer: ReturnType<typeof setTimeout> | undefined
  private run = 0
  private unsubscribe: (() => void)[] = []
  /** True while the last change was typing, so the word at the cursor is left alone. */
  private typing = false

  private view: EditorView

  constructor(view: EditorView) {
    this.view = view
    // Re-check when settings, dictionaries or the codex change.
    this.unsubscribe.push(
      useSpellStore.subscribe(() => this.schedule(0)),
      useDictionariesStore.subscribe((s, prev) => {
        if (s.own === prev.own) return
        // One may have been replaced or removed: its answers no longer hold.
        for (const lang of caches.keys()) if (lang.startsWith('own:')) caches.delete(lang)
        this.schedule(0)
      }),
      useProjectStore.subscribe((s, prev) => {
        if (s.project.codex !== prev.project.codex || s.project.dictionary !== prev.project.dictionary || s.project.languages !== prev.project.languages || s.project.calendar !== prev.project.calendar || spellLanguage(s.project) !== spellLanguage(prev.project)) this.schedule(0)
      }),
    )
    this.schedule(0)
  }

  update(view: EditorView, prev: EditorState) {
    this.view = view
    if (view.state.doc !== prev.doc) {
      this.typing = true
      this.schedule(TYPING_PAUSE_MS)
    } else if (this.typing && !view.state.selection.eq(prev.selection)) {
      // The cursor moved away from what was being typed: check it now.
      this.typing = false
      this.schedule(0)
    }
  }

  destroy() {
    clearTimeout(this.timer)
    this.run++
    this.unsubscribe.forEach((u) => u())
  }

  private schedule(ms: number) {
    clearTimeout(this.timer)
    this.timer = setTimeout(() => void this.check(), ms)
  }

  private async check() {
    const run = ++this.run
    const { view } = this
    if (!useSpellStore.getState().enabled) return this.publish(DecorationSet.empty)

    const doc = view.state.doc
    const lang = spellLanguage(useProjectStore.getState().project)
    const results = resultsFor(lang)
    const words = collectWords(doc)
    const unknown = [...new Set(words.map((w) => w.key).filter((k) => !results.has(k)))]
    if (unknown.length) {
      try {
        const wrong = new Set(await spellChecker.check(unknown, lang))
        for (const k of unknown) results.set(k, !wrong.has(k))
      } catch {
        // Engine or dictionary unavailable (an added one removed, say): leave the text unmarked rather than guess.
        if (run === this.run && !view.isDestroyed) this.publish(DecorationSet.empty)
        return
      }
      // The doc may have changed while we waited; start over with the new text.
      if (run !== this.run || view.isDestroyed) return
      if (this.view.state.doc !== doc) return this.schedule(0)
    }
    const { selection } = this.view.state
    const skip = this.typing && selection.empty ? selection.head : null
    this.publish(buildDecorations(this.view.state, collectWords(this.view.state.doc), skip, results))
  }

  private publish(decorations: DecorationSet) {
    if (this.view.isDestroyed) return
    // Redrawing marks under text that's still being composed (input method, voice typing) breaks it: check again later.
    if (this.view.composing) return this.schedule(TYPING_PAUSE_MS)
    this.view.dispatch(this.view.state.tr.setMeta(spellcheckKey, decorations).setMeta('addToHistory', false))
  }
}

/** The extension. Add it to the editor's `extensions`. */
export const Spellcheck = Extension.create({
  name: 'spellcheck',

  addProseMirrorPlugins() {
    return [
      new Plugin<DecorationSet>({
        key: spellcheckKey,
        state: {
          init: () => DecorationSet.empty,
          apply(tr, old) {
            const next = tr.getMeta(spellcheckKey) as DecorationSet | undefined
            return next ?? old.map(tr.mapping, tr.doc)
          },
        },
        props: {
          decorations: (state) => spellcheckKey.getState(state),
        },
        view: (view) => new SpellView(view),
      }),
    ]
  },
})

/**
 * The squiggle under document position `pos`, if any.
 *
 * @returns The flagged word and its range, for the right-click menu.
 */
export function misspellingAt(state: EditorState, pos: number): { word: string; from: number; to: number } | null {
  const set = spellcheckKey.getState(state)
  if (!set) return null
  const hit = set.find(pos, pos).find((d) => d.from <= pos && pos <= d.to)
  if (!hit) return null
  return { word: (hit.spec as SpellDecorationSpec).word, from: hit.from, to: hit.to }
}
