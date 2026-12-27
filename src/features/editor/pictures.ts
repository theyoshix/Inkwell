/**
 * Pictures and new pages in the prose (domain/pictures.ts). On the writing
 * page each is one quiet line, so it stays a page for words; the Layout view
 * is where they're seen and set. A double click, or Enter while one is
 * selected, goes there. Reading mode shows the pictures themselves
 * (`withShownPictures`).
 */
import { mergeAttributes, Node, type Editor, type Extensions } from '@tiptap/react'
import { NodeSelection, Plugin, PluginKey, TextSelection } from '@tiptap/pm/state'
import type { EditorView } from '@tiptap/pm/view'
import { PAGE_BREAK, PICTURE, readPicture, type PictureInfo } from '@/domain/pictures'
import { useLayoutStore } from '@/features/layout/layoutStore'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'

/** Open the Layout view at a block of the chapter being written. */
function showInLayout(view: EditorView, pos: number): boolean {
  const chapter = useWorkspaceStore.getState().activeChapterId
  if (!view.editable || !chapter) return false
  useLayoutStore.getState().showAt({ chapter, block: view.state.doc.resolve(pos).index(0) })
  return true
}

/** Double click and Enter on a block of type `name` open it in Layout. Typing with it selected goes after it, not in its place. */
const opensInLayout = (name: string) =>
  new Plugin({
    key: new PluginKey(`${name}Layout`),
    props: {
      handleDoubleClickOn: (view, _pos, node, nodePos) => node.type.name === name && showInLayout(view, nodePos),
      handleTextInput(view, _from, _to, text) {
        const { selection, schema, tr } = view.state
        if (!(selection instanceof NodeSelection) || selection.node.type.name !== name) return false
        const after = selection.to
        if (!selection.$to.nodeAfter?.isTextblock) tr.insert(after, schema.nodes.paragraph.create())
        tr.insertText(text, after + 1)
        view.dispatch(tr.setSelection(TextSelection.create(tr.doc, after + 1 + text.length)).scrollIntoView())
        return true
      },
      handleKeyDown(view, event) {
        const { selection } = view.state
        return event.key === 'Enter' && selection instanceof NodeSelection && selection.node.type.name === name && showInLayout(view, selection.from)
      },
    },
  })

/** A picture in the text. Part of `manuscriptSchema`. */
export const Picture = Node.create({
  name: PICTURE,
  group: 'block',
  atom: true,
  selectable: true,

  // A chapter that opens with one starts with the cursor in its first words, not with this selected.
  onCreate() {
    const { doc, selection } = this.editor.state
    if (selection instanceof NodeSelection && selection.from === 0 && (selection.node.type.name === PICTURE || selection.node.type.name === PAGE_BREAK)) this.editor.view.dispatch(this.editor.state.tr.setSelection(TextSelection.near(doc.resolve(selection.to))))
  },

  addAttributes() {
    const kept = (field: keyof PictureInfo) => ({
      default: field === 'size' ? 'text' : field === 'share' ? 100 : field === 'w' || field === 'h' ? 1 : '',
      parseHTML: (el: HTMLElement) => readPicture({ [field]: el.getAttribute(`data-${field}`) })[field],
      renderHTML: (attrs: Record<string, unknown>) => ({ [`data-${field}`]: attrs[field] }),
    })
    return { image: kept('image'), name: kept('name'), size: kept('size'), share: kept('share'), caption: kept('caption'), alt: kept('alt'), w: kept('w'), h: kept('h') }
  },

  parseHTML() {
    return [{ tag: 'figure[data-image]' }]
  },

  renderHTML({ node, HTMLAttributes }) {
    const { name, size } = readPicture(node.attrs)
    return ['figure', mergeAttributes({ class: 'layout-mark layout-mark--picture', 'data-tip': 'Double-click to see it on the page' }, HTMLAttributes), ['span', {}, `${name || 'Picture'}${size === 'page' ? ' · full page' : ''}`]]
  },

  addProseMirrorPlugins() {
    return [opensInLayout(PICTURE)]
  },
})

/** A new page in the text. Part of `manuscriptSchema`. */
export const PageBreak = Node.create({
  name: PAGE_BREAK,
  group: 'block',
  atom: true,
  selectable: true,

  parseHTML() {
    return [{ tag: 'div[data-page-break]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes({ class: 'layout-mark layout-mark--page', 'data-page-break': '' }, HTMLAttributes), ['span', {}, 'New page']]
  },

  addProseMirrorPlugins() {
    return [opensInLayout(PAGE_BREAK)]
  },
})

/** The picture as a reader sees it, with its caption. */
const ShownPicture = Picture.extend({
  addNodeView() {
    return ({ node }) => {
      const { image, name, size, share, caption, alt } = readPicture(node.attrs)
      const dom = document.createElement('figure')
      dom.className = `shown-picture shown-picture--${size}`
      const data = useProjectStore.getState().project.images?.[image]
      if (data) {
        const img = document.createElement('img')
        img.src = data
        img.alt = alt
        if (size === 'text') img.style.width = `${share}%`
        dom.append(img)
      } else dom.append(`${name || 'A picture'} is missing.`)
      if (caption && size !== 'page') {
        const under = document.createElement('figcaption')
        under.textContent = caption
        dom.append(under)
      }
      return { dom }
    }
  },
})

/** `schema` for a page that's read, not written: its pictures are shown. */
export const withShownPictures = (schema: Extensions): Extensions => schema.map((e) => (e === Picture ? ShownPicture : e))

/** Put a block after the paragraph the cursor is in, and the cursor after it. */
function insertBlock(editor: Editor, content: { type: string; attrs?: PictureInfo }): boolean {
  if (!editor.isEditable) return false
  const { $from } = editor.state.selection
  const at = $from.depth > 0 ? $from.after(1) : $from.pos
  // On into the paragraph that's there already, or a new one at the chapter's end.
  const more = !!editor.state.doc.resolve(at).nodeAfter?.isTextblock
  return editor
    .chain()
    .focus()
    .insertContentAt(at, more ? [content] : [content, { type: 'paragraph' }])
    .setTextSelection(at + 2)
    .run()
}

/** Start a new page at the cursor (after the current paragraph). */
export const insertPageBreak = (editor: Editor) => insertBlock(editor, { type: PAGE_BREAK })

/** Put a picture at the cursor (after the current paragraph). Its data goes in the project first (`choosePicture`). */
export const insertPicture = (editor: Editor, picture: PictureInfo) => insertBlock(editor, { type: PICTURE, attrs: picture })
