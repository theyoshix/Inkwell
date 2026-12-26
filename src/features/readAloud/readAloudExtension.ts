/**
 * TipTap extension: where reading aloud has got to. The sentence being read
 * has a soft highlight and the word being said a stronger one. The places are
 * kept here because they follow edits: type above the voice, and it still
 * carries on from the right spot.
 */
import { Extension, type Editor } from '@tiptap/react'
import { Plugin, PluginKey, type EditorState } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import type { Span } from './sentences'
import './readAloud.css'

/** Where reading has got to. */
export interface ReadingPlace {
  sentence: Span
  word: Span | null
  /** Where to stop (a selection's end), or null for the end of the chapter. */
  until: number | null
}

const readAloudKey = new PluginKey<ReadingPlace | null>('readAloud')

/** Where reading has got to in this editor, or null when nothing's being read. */
export const readingPlace = (state: EditorState): ReadingPlace | null => readAloudKey.getState(state) ?? null

/** Move the marks (null clears them). Not an edit: nothing to undo or save. */
export function setReadingPlace(editor: Editor, place: ReadingPlace | null): void {
  editor.view.dispatch(editor.state.tr.setMeta(readAloudKey, { place }).setMeta('addToHistory', false))
}

/** The marks for reading aloud (see the file comment). */
export const ReadAloud = Extension.create({
  name: 'readAloud',
  addProseMirrorPlugins() {
    return [
      new Plugin<ReadingPlace | null>({
        key: readAloudKey,
        state: {
          init: () => null,
          apply(tr, old) {
            const meta = tr.getMeta(readAloudKey) as { place: ReadingPlace | null } | undefined
            if (meta) return meta.place
            if (!old || !tr.docChanged) return old
            // What's typed at a sentence's edge isn't part of what was read.
            const follow = (s: Span): Span => {
              const from = tr.mapping.map(s.from, 1)
              return { from, to: Math.max(from, tr.mapping.map(s.to, -1)) }
            }
            return { sentence: follow(old.sentence), word: old.word && follow(old.word), until: old.until === null ? null : tr.mapping.map(old.until, -1) }
          },
        },
        props: {
          decorations(state) {
            const place = readAloudKey.getState(state)
            if (!place) return null
            const mark = (s: Span | null, className: string) => (s && s.to > s.from ? [Decoration.inline(s.from, s.to, { class: className })] : [])
            return DecorationSet.create(state.doc, [...mark(place.sentence, 'read-aloud-sentence'), ...mark(place.word, 'read-aloud-word')])
          },
        },
      }),
    ]
  },
})
