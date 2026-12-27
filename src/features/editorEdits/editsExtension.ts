/**
 * TipTap extension showing an editor's changes in the prose: what they'd take
 * out is struck through, and what they'd put in stands beside it. They're
 * decorations, so nothing is in the chapter until it's accepted; they follow
 * the text as it's edited, and one whose words change under it goes from view.
 */
import { Extension, type Editor } from '@tiptap/react'
import type { Node as PMNode } from '@tiptap/pm/model'
import { Plugin, PluginKey, type EditorState } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import type { EditorEditRun, Id } from '@/domain/types'
import { SCENE_BREAK } from '@/features/editor/sceneBreak'
import { useReviewStore } from './reviewStore'

/** A change in the open chapter, and where it is. */
export interface PlacedEdit {
  id: Id
  from: number
  to: number
  insert: EditorEditRun[][]
}

interface Item extends PlacedEdit {
  /** The words it takes out, as they were when it was placed. */
  was: string
}

interface EditsState {
  items: Item[]
  shown: DecorationSet
}

const key = new PluginKey<EditsState>('editorEdits')
/** What marks a transaction as the review's own. */
export const REVIEW = 'editorEditsReview'

const wordsIn = (doc: PMNode, from: number, to: number) => doc.textBetween(from, to, '\n', '￼')

/** The words to be put in, drawn at their place. */
function drawInsert({ id, insert }: Item): HTMLElement {
  const el = document.createElement('span')
  el.className = 'editor-edit-ins'
  el.dataset.edit = id
  el.contentEditable = 'false'
  insert.forEach((line, i) => {
    if (i) el.append(Object.assign(document.createElement('span'), { className: 'editor-edit-para', textContent: '¶' }))
    for (const run of line) {
      const piece = document.createElement('span')
      piece.textContent = run.text
      if (run.bold) piece.style.fontWeight = 'bold'
      if (run.italic) piece.style.fontStyle = 'italic'
      if (run.underline || run.strike) piece.style.textDecoration = [run.underline && 'underline', run.strike && 'line-through'].filter(Boolean).join(' ')
      el.append(piece)
    }
  })
  return el
}

function draw(doc: PMNode, items: Item[]): DecorationSet {
  return DecorationSet.create(doc, items.flatMap((item) => {
    const { id, from, to, insert } = item
    const out: Decoration[] = []
    if (from < to) {
      out.push(Decoration.inline(from, to, { class: 'editor-edit-del', 'data-edit': id }))
      doc.nodesBetween(from, to, (node, pos) => {
        if (node.type.name === SCENE_BREAK) out.push(Decoration.node(pos, pos + node.nodeSize, { class: 'editor-edit-del', 'data-edit': id }))
      })
    }
    if (insert.length > 1 || insert[0]?.length) out.push(Decoration.widget(to, () => drawInsert(item), { side: 1, key: id, ignoreSelection: true }))
    return out
  }))
}

/** The changes showing in the open chapter, in the order they come. */
export const placedEdits = (state: EditorState): readonly PlacedEdit[] => key.getState(state)?.items ?? []

/** Show these changes, in place of any there were. They must be in order and not overlap (`placedInOrder`). */
export function showEdits(editor: Editor, edits: readonly PlacedEdit[]) {
  if (!edits.length && !placedEdits(editor.state).length) return
  editor.view.dispatch(editor.state.tr.setMeta(key, edits).setMeta('addToHistory', false))
}

/** The extension. Add it to the editor's `extensions`. */
export const EditorEdits = Extension.create({
  name: 'editorEdits',

  addProseMirrorPlugins() {
    return [
      new Plugin<EditsState>({
        key,
        state: {
          init: () => ({ items: [], shown: DecorationSet.empty }),
          apply(tr, old) {
            const fresh = tr.getMeta(key) as PlacedEdit[] | undefined
            if (fresh) {
              const items = fresh.map((e) => ({ ...e, was: wordsIn(tr.doc, e.from, e.to) }))
              return { items, shown: draw(tr.doc, items) }
            }
            if (!tr.docChanged || !old.items.length) return old
            const items = old.items.flatMap((item): Item[] => {
              const from = tr.mapping.map(item.from, item.from === item.to ? -1 : 1)
              const to = item.from === item.to ? from : tr.mapping.map(item.to, -1)
              return from <= to && wordsIn(tr.doc, from, to) === item.was ? [{ ...item, from, to }] : []
            })
            return { items, shown: draw(tr.doc, items) }
          },
        },
        props: {
          decorations: (state) => key.getState(state)?.shown,
          handleClick(view, pos) {
            const hit = placedEdits(view.state).find((e) => pos >= e.from && pos <= e.to)
            if (hit) useReviewStore.setState({ activeId: hit.id })
            return false
          },
        },
      }),
    ]
  },
})
