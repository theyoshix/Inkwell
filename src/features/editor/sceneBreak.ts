import { mergeAttributes, Node, nodeInputRule, type Editor } from '@tiptap/react'
import { Plugin, PluginKey, type EditorState, type Transaction } from '@tiptap/pm/state'
import { newId } from '@/domain/types'

/** The node's name: kept as TipTap's `horizontalRule`, so older chapters, import and export read it as before. */
export const SCENE_BREAK = 'horizontalRule'

/**
 * The id a scene break without one gets: its place among the chapter's
 * breaks ("#1" for the first). The scene list uses the same key before the
 * chapter is next opened, so a summary typed in the outline stays with it.
 */
export const fallbackSceneId = (ordinal: number) => `#${ordinal}`

/** A transaction giving every scene break an id, unique in the chapter; null if they all have one. */
export function sceneIdsTransaction(state: EditorState): Transaction | null {
  const tr = state.tr
  const seen = new Set<string>()
  let ordinal = 0
  state.doc.forEach((node, pos) => {
    if (node.type.name !== SCENE_BREAK) return
    ordinal++
    const id = node.attrs.id as string | null
    if (id && !seen.has(id)) {
      seen.add(id)
      return
    }
    // Missing (an older chapter, an import) or a copy (pasted): a fresh one.
    let fresh = id ? newId('sc') : fallbackSceneId(ordinal)
    while (seen.has(fresh)) fresh = newId('sc')
    seen.add(fresh)
    tr.setNodeMarkup(pos, undefined, { ...node.attrs, id: fresh })
  })
  return tr.docChanged ? tr.setMeta('addToHistory', false) : null
}

/**
 * A scene break: the line between two scenes of a chapter, drawn as ⁂.
 * Each carries an id, so the scene after it keeps its summary
 * (`Chapter.sceneSummaries`) wherever the break moves. Typed as `***` or
 * `---` on an empty line, or inserted with Ctrl+Alt+Enter.
 */
export const SceneBreak = Node.create({
  name: SCENE_BREAK,
  group: 'block',
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      id: {
        default: null,
        parseHTML: (el) => el.getAttribute('data-scene'),
        renderHTML: (attrs) => (attrs.id ? { 'data-scene': attrs.id } : {}),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'hr' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['hr', mergeAttributes({ class: 'scene-break' }, HTMLAttributes)]
  },

  addInputRules() {
    return [nodeInputRule({ find: /^(?:---|—-|___\s|\*\*\*\s)$/, type: this.type })]
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('sceneIds'),
        appendTransaction: (trs, _old, state) => (trs.some((t) => t.docChanged) ? sceneIdsTransaction(state) : null),
        // A chapter opened for the first time since it got breaks: give them ids now.
        view: (view) => {
          const tr = sceneIdsTransaction(view.state)
          if (tr) queueMicrotask(() => !view.isDestroyed && view.dispatch(tr))
          return {}
        },
      }),
    ]
  },
})

/** Put a scene break at the cursor (after the current paragraph), and the cursor after it. */
export function insertSceneBreak(editor: Editor): boolean {
  const { $from } = editor.state.selection
  // At the end of the block the cursor is in, so a paragraph isn't split mid-sentence.
  const at = $from.depth > 0 ? $from.after(1) : $from.pos
  return editor
    .chain()
    .focus()
    .insertContentAt(at, [{ type: SCENE_BREAK }, { type: 'paragraph' }])
    .setTextSelection(at + 2)
    .run()
}
