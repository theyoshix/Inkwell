/**
 * The note node: a numbered marker in the prose holding the note's text
 * (`attrs.text`), so a note moves, copies and undoes with its sentence.
 * Numbers come from a decoration (`data-n`), worked out again whenever the
 * chapter changes; the tooltip shows the note. Clicking a note, or Enter
 * while it's selected, opens the note editor (only where the page is
 * editable: reading mode just shows the tooltip).
 */
import { mergeAttributes, Node, type Editor } from '@tiptap/react'
import type { Node as PMNode } from '@tiptap/pm/model'
import { NodeSelection, Plugin, PluginKey, TextSelection, type EditorState, type Transaction } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { newId } from '@/domain/types'
import { useNoteEditorStore } from './noteEditorStore'
import { NOTE, noteTip } from './notes'
import './notes.css'

/** Where a note is in a document, or null. */
export function findNote(doc: PMNode, id: string): { pos: number; node: PMNode } | null {
  let found: { pos: number; node: PMNode } | null = null
  doc.descendants((node, pos) => {
    if (found) return false
    if (node.type.name === NOTE && node.attrs.id === id) found = { pos, node }
    return true
  })
  return found
}

/** Numbers and tooltips for every note, in reading order. */
function numberNotes(doc: PMNode): DecorationSet {
  const decorations: Decoration[] = []
  doc.descendants((node, pos) => {
    if (node.type.name !== NOTE) return true
    const n = decorations.length + 1
    decorations.push(Decoration.node(pos, pos + node.nodeSize, { 'data-n': String(n), 'data-tip': noteTip(n, node.attrs.text as string), 'aria-label': `Note ${n}` }))
    return false
  })
  return DecorationSet.create(doc, decorations)
}

/** A transaction giving every note a unique id (a pasted copy gets a new one); null when they already are. */
export function noteIdsTransaction(state: EditorState): Transaction | null {
  const tr = state.tr
  const seen = new Set<string>()
  state.doc.descendants((node, pos) => {
    if (node.type.name !== NOTE) return true
    const id = node.attrs.id as string | null
    if (id && !seen.has(id)) seen.add(id)
    else {
      const fresh = newId('fn')
      seen.add(fresh)
      tr.setNodeMarkup(pos, undefined, { ...node.attrs, id: fresh })
    }
    return false
  })
  return tr.docChanged ? tr.setMeta('addToHistory', false) : null
}

const numbersKey = new PluginKey<DecorationSet>('noteNumbers')

/** A footnote or endnote (see the file comment). Part of `manuscriptSchema`. */
export const Note = Node.create({
  name: NOTE,
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      id: { default: null, parseHTML: (el) => el.getAttribute('data-note'), renderHTML: (a) => (a.id ? { 'data-note': a.id } : {}) },
      text: { default: '', parseHTML: (el) => el.getAttribute('data-text') ?? '', renderHTML: (a) => ({ 'data-text': a.text }) },
    }
  },

  parseHTML() {
    return [{ tag: 'sup[data-note]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['sup', mergeAttributes({ class: 'note-ref' }, HTMLAttributes)]
  },

  addProseMirrorPlugins() {
    return [
      new Plugin<DecorationSet>({
        key: numbersKey,
        state: {
          init: (_, state) => numberNotes(state.doc),
          apply: (tr, old) => (tr.docChanged ? numberNotes(tr.doc) : old),
        },
        appendTransaction: (trs, _old, state) => (trs.some((t) => t.docChanged) ? noteIdsTransaction(state) : null),
        props: {
          decorations: (state) => numbersKey.getState(state),
          handleDOMEvents: {
            // On a read-only page a note is only its tooltip: pressing on it doesn't select it (nothing to comment on).
            mousedown(view, event) {
              if (view.editable || !(event.target instanceof Element) || !event.target.closest('sup.note-ref')) return false
              event.preventDefault()
              return true
            },
          },
          handleClickOn(view, _pos, node) {
            if (node.type.name !== NOTE || !view.editable) return false
            useNoteEditorStore.getState().open(node.attrs.id as string)
            return true
          },
          handleKeyDown(view, event) {
            const sel = view.state.selection
            if (event.key !== 'Enter' || !view.editable || !(sel instanceof NodeSelection) || sel.node.type.name !== NOTE) return false
            useNoteEditorStore.getState().open(sel.node.attrs.id as string)
            return true
          },
        },
      }),
    ]
  },
})

/**
 * Add a note after the selection (or at the cursor) and open it for writing.
 * It's added outside undo history: saving it with text makes the one undo
 * step (`saveNote`), and closing it empty takes it away again.
 */
export function insertNote(editor: Editor): boolean {
  if (!editor.isEditable) return false
  const id = newId('fn')
  const at = editor.state.selection.to
  const node = editor.schema.nodes[NOTE].create({ id, text: '' })
  // Not everywhere takes one (a code block holds plain text only).
  const $at = editor.state.doc.resolve(at)
  if (!$at.parent.canReplaceWith($at.index(), $at.index(), node.type)) return false
  const tr = editor.state.tr.insert(at, node).setMeta('addToHistory', false)
  tr.setSelection(NodeSelection.create(tr.doc, at))
  editor.view.dispatch(tr)
  useNoteEditorStore.getState().open(id, true)
  return true
}

/**
 * Keep what was written in a note, as one undo step. Empty text removes the
 * note. A new note (`fresh`) is put back as a whole, so undo takes it away
 * in one go rather than leaving an empty marker.
 */
export function saveNote(editor: Editor, id: string, text: string, fresh = false) {
  const found = findNote(editor.state.doc, id)
  if (!found) return
  const { pos, node } = found
  const tr = editor.state.tr
  if (fresh) {
    // Out of history, then back in with its text as the step undo sees.
    editor.view.dispatch(tr.delete(pos, pos + node.nodeSize).setMeta('addToHistory', false))
    if (!text) return
    const back = editor.state.tr.insert(pos, node.type.create({ ...node.attrs, text }))
    editor.view.dispatch(back.setSelection(TextSelection.create(back.doc, pos + 1)))
    return
  }
  if (!text) editor.view.dispatch(tr.delete(pos, pos + node.nodeSize))
  else if (text !== node.attrs.text) editor.view.dispatch(tr.setNodeMarkup(pos, undefined, { ...node.attrs, text }))
}

/** Delete a note (one undo step). */
export function removeNote(editor: Editor, id: string) {
  const found = findNote(editor.state.doc, id)
  if (found) editor.view.dispatch(editor.state.tr.delete(found.pos, found.pos + found.node.nodeSize))
}
