/**
 * TipTap extension behind focus and typewriter modes.
 *
 * - Marks the top-level block holding the cursor with `is-current-block`. CSS
 *   fades the others only in focus mode with dimming on, so the decoration can
 *   always be present and toggling needs no editor update.
 * - Typewriter mode: after each change of text or cursor, scrolls the page so
 *   the cursor's line sits in the middle of the scroll area. Only while the
 *   editor has focus, so clicking around with the mouse doesn't jump the page.
 */
import { Extension } from '@tiptap/react'
import { Plugin, PluginKey, type EditorState } from '@tiptap/pm/state'
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view'
import { useWritingModeStore } from './writingModeStore'

const key = new PluginKey('writingMode')

function currentBlock(state: EditorState): DecorationSet {
  const { $head } = state.selection
  if ($head.depth < 1) return DecorationSet.empty
  const start = $head.before(1)
  const node = state.doc.nodeAt(start)
  if (!node) return DecorationSet.empty
  return DecorationSet.create(state.doc, [Decoration.node(start, start + node.nodeSize, { class: 'is-current-block' })])
}

/**
 * Scroll the page so the cursor is vertically centered.
 * @returns how far it scrolled, in pixels (0 if nothing to do).
 */
export function centerCursor(view: EditorView): number {
  const scroller = view.dom.closest<HTMLElement>('.write-page')
  if (!scroller) return 0
  const caret = view.coordsAtPos(view.state.selection.head)
  const box = scroller.getBoundingClientRect()
  const lineMiddle = (caret.top + caret.bottom) / 2
  const delta = Math.round(lineMiddle - (box.top + scroller.clientHeight / 2))
  if (Math.abs(delta) < 2) return 0
  scroller.scrollTop += delta
  return delta
}

/** The extension. Add it to the editor's `extensions`. */
export const WritingMode = Extension.create({
  name: 'writingMode',

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key,
        state: {
          init: (_, state) => currentBlock(state),
          apply: (tr, old, _oldState, newState) => (tr.docChanged || tr.selectionSet ? currentBlock(newState) : old),
        },
        props: {
          decorations: (state) => key.getState(state) as DecorationSet,
        },
        view: () => ({
          update(view, prev) {
            if (!useWritingModeStore.getState().typewriter || !view.hasFocus()) return
            if (prev.doc.eq(view.state.doc) && prev.selection.eq(view.state.selection)) return
            centerCursor(view)
          },
        }),
      }),
    ]
  },
})
