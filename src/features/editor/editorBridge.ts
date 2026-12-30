import type { Editor } from '@tiptap/react'

let active: Editor | null = null
const listeners = new Set<(editor: Editor | null) => void>()

/**
 * Lets other features (AI panel, command palette) act on the live editor
 * without prop-drilling. Only one chapter editor is mounted at a time.
 */
export const editorBridge = {
  /** Called by ChapterEditor on mount (editor) and unmount (null). */
  register(editor: Editor | null) {
    active = editor
    for (const fn of listeners) fn(editor)
  },
  /**
   * Be told when the mounted editor changes (a chapter opens or closes).
   * @returns a function that unsubscribes.
   */
  subscribe(fn: (editor: Editor | null) => void): () => void {
    listeners.add(fn)
    return () => void listeners.delete(fn)
  },
  /**
   * Put the keyboard in the page once the next chapter's editor is mounted
   * (a chapter opened from the keyboard, whose card or row has gone). Gives
   * up after two seconds.
   */
  focusNext() {
    const stop = editorBridge.subscribe((editor) => {
      if (!editor) return
      stop()
      requestAnimationFrame(() => {
        if (!editor.isDestroyed) editor.commands.focus()
      })
    })
    setTimeout(stop, 2000)
  },
  /** The mounted editor, or null if none (canvas view) or it was destroyed. */
  get(): Editor | null {
    return active && !active.isDestroyed ? active : null
  },
  /**
   * Put plain prose in at the cursor, or after what's selected: nothing that's
   * there is replaced. Blank lines in `text` become separate paragraphs.
   * @returns false if no editor is mounted.
   */
  insertProse(text: string) {
    const editor = editorBridge.get()
    if (!editor) return false
    const paragraphs = text.trim().split(/\n{2,}/).map((p) => ({
      type: 'paragraph',
      content: [{ type: 'text', text: p.trim() }],
    }))
    // Always as nodes: a string would be read as HTML, so "<b>" in a reply would turn into formatting.
    // One paragraph goes in as text, inside the paragraph the cursor is in.
    return editor.chain().focus().setTextSelection(editor.state.selection.to).insertContent(paragraphs.length === 1 ? paragraphs[0].content : paragraphs).run()
  },
}
