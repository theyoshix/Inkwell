/**
 * TipTap extension: word watch in the chapter being written (off unless the
 * writer turns it on). Each hit from `watchBlocks` becomes a faint highlight,
 * `watch-mark watch-mark--<kind>`, with what it means in its tooltip. Marks
 * follow edits as you type and are found again after a pause, or at once when
 * the preference, the watch list or the codex changes.
 */
import { Extension } from '@tiptap/react'
import type { Node as PMNode } from '@tiptap/pm/model'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view'
import { useProjectStore } from '@/features/project/projectStore'
import { usePrefsStore } from '@/ui'
import { codexWords, watchBlocks, type WatchKind } from './wordWatch'
import './wordwatch.css'

/** Plugin key; a transaction with this meta set to true asks for the marks to be found again. */
export const wordWatchKey = new PluginKey<DecorationSet>('wordWatch')

/** Pause after typing before marks are found again. */
const PAUSE_MS = 400

// Codex words, worked out once per version of the codex.
let names: { codex: unknown; words: Set<string> } | null = null
function namesFor(codex: Parameters<typeof codexWords>[0]) {
  if (names?.codex !== codex) names = { codex, words: codexWords(codex) }
  return names.words
}

/** Every word-watch mark in the document, or none while it's off. */
function findMarks(doc: PMNode): DecorationSet {
  const prefs = usePrefsStore.getState()
  if (!prefs.wordWatch) return DecorationSet.empty
  const { project } = useProjectStore.getState()
  const blocks: string[] = []
  const starts: number[] = []
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true
    // Leaf inline nodes count as one character, so offsets line up with document positions.
    blocks.push(node.textBetween(0, node.content.size, undefined, '￼'))
    starts.push(pos + 1)
    return false
  })
  const hits = watchBlocks(blocks, { list: project.watchWords ?? [], prefer: project.houseStyle?.prefer, off: prefs.wordWatchOff as WatchKind[], names: namesFor(project.codex) })
  return DecorationSet.create(
    doc,
    hits.map((h) => Decoration.inline(starts[h.block] + h.from, starts[h.block] + h.to, { class: `watch-mark watch-mark--${h.kind}`, 'data-tip': h.tip })),
  )
}

/** How soon to try again when text was still being composed. */
const COMPOSING_RETRY_MS = 250

/** Finds marks again after typing pauses, and when what's watched changes. */
class WatchView {
  private timer: ReturnType<typeof setTimeout> | undefined
  private unsubscribe: (() => void)[]
  private view: EditorView

  constructor(view: EditorView) {
    this.view = view
    this.unsubscribe = [
      useProjectStore.subscribe((s, prev) => {
        if (s.project.watchWords !== prev.project.watchWords || s.project.houseStyle !== prev.project.houseStyle || s.project.codex !== prev.project.codex) this.refresh(0)
      }),
      usePrefsStore.subscribe((s, prev) => {
        if (s.wordWatch !== prev.wordWatch || s.wordWatchOff !== prev.wordWatchOff) this.refresh(0)
      }),
    ]
  }

  update(view: EditorView) {
    this.view = view
  }

  /** Ask for the marks to be found again after `ms`. */
  refresh(ms: number) {
    clearTimeout(this.timer)
    this.timer = setTimeout(() => {
      if (this.view.isDestroyed) return
      // Redrawing marks under text that's still being composed (input method, voice typing) breaks it: wait.
      if (this.view.composing) return this.refresh(COMPOSING_RETRY_MS)
      this.view.dispatch(this.view.state.tr.setMeta(wordWatchKey, true).setMeta('addToHistory', false))
    }, ms)
  }

  destroy() {
    clearTimeout(this.timer)
    this.unsubscribe.forEach((u) => u())
  }
}

/** Word watch in the prose (see the file comment). */
export const WordWatch = Extension.create({
  name: 'wordWatch',
  addProseMirrorPlugins() {
    let watcher: WatchView | null = null
    return [
      new Plugin<DecorationSet>({
        key: wordWatchKey,
        state: {
          init: (_, state) => findMarks(state.doc),
          apply(tr, old) {
            if (tr.getMeta(wordWatchKey)) return findMarks(tr.doc)
            if (!tr.docChanged) return old
            // Follow the edit now; find marks properly once typing pauses.
            if (usePrefsStore.getState().wordWatch) watcher?.refresh(PAUSE_MS)
            return old.map(tr.mapping, tr.doc)
          },
        },
        view: (view) => (watcher = new WatchView(view)),
        props: { decorations: (state) => wordWatchKey.getState(state) },
      }),
    ]
  },
})
