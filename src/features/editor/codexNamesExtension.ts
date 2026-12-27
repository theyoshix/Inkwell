/**
 * TipTap extension: names from the codex, marked in the prose.
 *
 * Every name and alias of every entry is found with the companion's matcher
 * (`createNameMatcher`: whole words, longest first, a capitalised name only
 * counts capitalised) and marked with an inline decoration carrying the
 * entry's id and kind (`codex-name codex-name--character`, `data-entry`).
 * The chapter editor uses them for the hover preview and Ctrl+click to pin;
 * how visible they are is a preference (`proseNames`: off, on hover,
 * underlined), applied with CSS, and "off" draws none at all.
 *
 * Words of the story's own languages (features/languages) are marked the same
 * way (`lang-word`, `data-word`), so pointing at one shows what it means.
 *
 * Marks follow edits as you type and are found again after a short pause, or
 * at once when the codex or the preference changes.
 */
import { Extension } from '@tiptap/react'
import type { Node as PMNode } from '@tiptap/pm/model'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view'
import type { CodexEntry, Id } from '@/domain/types'
import { createNameMatcher, type NameMatch } from '@/features/ai/references'
import { wordPlaces } from '@/features/languages/languages'
import { useProjectStore } from '@/features/project/projectStore'
import { usePrefsStore } from '@/ui'

/** Plugin key; a transaction with this meta set to true asks for the names to be found again. */
export const codexNamesKey = new PluginKey<DecorationSet>('codexNames')

/** Pause after typing before names are found again. */
const PAUSE_MS = 250

// One compiled matcher per version of the codex.
let cached: { codex: Record<Id, CodexEntry>; match: (text: string) => NameMatch[] } | null = null
function matcherFor(codex: Record<Id, CodexEntry>) {
  if (cached?.codex !== codex) {
    cached = { codex, match: createNameMatcher(Object.values(codex).map((e) => ({ id: e.id, kind: e.kind, names: [e.name, ...e.aliases] }))) }
  }
  return cached.match
}

/** Every codex name and word of the story's languages in the document, as decorations. */
function findNames(doc: PMNode): DecorationSet {
  if (usePrefsStore.getState().proseNames === 'off') return DecorationSet.empty
  const { codex, languages } = useProjectStore.getState().project
  const match = matcherFor(codex)
  const decos: Decoration[] = []
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true
    // Leaf inline nodes count as one character, so offsets line up with document positions.
    const text = node.textBetween(0, node.content.size, undefined, '￼')
    const names = match(text)
    for (const m of names) {
      decos.push(
        Decoration.inline(pos + 1 + m.from, pos + 1 + m.to, {
          class: `codex-name codex-name--${m.target.kind}`,
          'data-entry': m.target.id,
        }),
      )
    }
    for (const w of wordPlaces(languages, text)) {
      // A name that is also a word, or has one in it, is the name.
      if (names.some((m) => m.from < w.to && w.from < m.to)) continue
      decos.push(Decoration.inline(pos + 1 + w.from, pos + 1 + w.to, { class: 'lang-word', 'data-word': text.slice(w.from, w.to).toLowerCase() }))
    }
    return false
  })
  return DecorationSet.create(doc, decos)
}

/** Finds names again after typing pauses, and when the codex or the preference changes. */
class NamesView {
  private timer: ReturnType<typeof setTimeout> | undefined
  private unsubscribe: (() => void)[]
  private view: EditorView

  constructor(view: EditorView) {
    this.view = view
    this.unsubscribe = [
      useProjectStore.subscribe((s, prev) => {
        if (s.project.codex !== prev.project.codex || s.project.languages !== prev.project.languages) this.refresh(0)
      }),
      usePrefsStore.subscribe((s, prev) => {
        if (s.proseNames !== prev.proseNames) this.refresh(0)
      }),
    ]
  }

  update(view: EditorView) {
    this.view = view
  }

  /** Ask for the names to be found again after `ms`. */
  refresh(ms: number) {
    clearTimeout(this.timer)
    this.timer = setTimeout(() => {
      if (this.view.isDestroyed) return
      // Redrawing marks under text that's still being composed (input method, voice typing) breaks it: wait.
      if (this.view.composing) return this.refresh(PAUSE_MS)
      this.view.dispatch(this.view.state.tr.setMeta(codexNamesKey, true))
    }, ms)
  }

  destroy() {
    clearTimeout(this.timer)
    this.unsubscribe.forEach((u) => u())
  }
}

/** Codex names in the prose (see the file comment). */
export const CodexNames = Extension.create({
  name: 'codexNames',
  addProseMirrorPlugins() {
    let names: NamesView | null = null
    return [
      new Plugin<DecorationSet>({
        key: codexNamesKey,
        state: {
          init: (_, state) => findNames(state.doc),
          apply(tr, old) {
            if (tr.getMeta(codexNamesKey)) return findNames(tr.doc)
            if (!tr.docChanged) return old
            // Follow the edit now; find names properly once typing pauses.
            names?.refresh(PAUSE_MS)
            return old.map(tr.mapping, tr.doc)
          },
        },
        view: (view) => (names = new NamesView(view)),
        props: { decorations: (state) => codexNamesKey.getState(state) },
      }),
    ]
  },
})
