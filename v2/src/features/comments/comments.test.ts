// @vitest-environment happy-dom
import { Editor } from '@tiptap/core'
import { afterEach, describe, expect, it } from 'vitest'
import { manuscriptSchema } from '@/features/editor/schema'
import { addComment, addCommentAt, addComments, collectComments, commentsAt, deleteComment, deleteComments, stackCards, updateComment } from './comments'

let editor: Editor | undefined
afterEach(() => editor?.destroy())

/** "Captain Voss read the ash." — "Voss" is 9..13, "read the ash" 14..26. */
function makeEditor() {
  editor = new Editor({ extensions: manuscriptSchema, content: '<p>Captain Voss read the ash.</p>' })
  return editor
}

describe('comments', () => {
  it('comments on the selection and reads it back', () => {
    const ed = makeEditor()
    ed.commands.setTextSelection({ from: 9, to: 13 })
    const id = addComment(ed, { text: 'Introduce him earlier?' })!
    expect(collectComments(ed.state.doc)).toMatchObject([{ id, text: 'Introduce him earlier?', author: 'writer', resolved: false, from: 9, to: 13, quote: 'Voss' }])
  })

  it('needs a selection', () => {
    const ed = makeEditor()
    ed.commands.setTextSelection(5)
    expect(addComment(ed)).toBeNull()
  })

  it('lets comments overlap, and finds the innermost', () => {
    const ed = makeEditor()
    const outer = addCommentAt(ed, 1, 26, { text: 'Whole line' })!
    const inner = addCommentAt(ed, 9, 13, { text: 'Name' })!
    expect(collectComments(ed.state.doc).map((c) => c.id)).toEqual([outer, inner])
    expect(commentsAt(collectComments(ed.state.doc), 10).map((c) => c.id)).toEqual([inner, outer])
  })

  it('keeps one comment whole across bold text', () => {
    const ed = makeEditor()
    ed.commands.setTextSelection({ from: 9, to: 13 })
    ed.commands.toggleBold()
    const id = addCommentAt(ed, 1, 26, { text: 'x' })!
    expect(collectComments(ed.state.doc)).toMatchObject([{ id, from: 1, to: 26 }])
  })

  it('edits, resolves and deletes, keeping the prose', () => {
    const ed = makeEditor()
    const id = addCommentAt(ed, 9, 13, { text: 'a' })!
    updateComment(ed, id, { text: 'b', resolved: true })
    expect(collectComments(ed.state.doc)[0]).toMatchObject({ text: 'b', resolved: true, from: 9, to: 13 })
    deleteComment(ed, id)
    expect(collectComments(ed.state.doc)).toEqual([])
    expect(ed.getText()).toBe('Captain Voss read the ash.')
  })

  it('adds and removes several at once, as one undo step', () => {
    const ed = makeEditor()
    const ids = addComments(ed, [{ from: 9, to: 13, text: 'a' }, { from: 14, to: 18, text: 'b' }, { from: 5, to: 5, text: 'empty' }], 'lunaris')
    expect(ids).toHaveLength(2)
    expect(collectComments(ed.state.doc).map((c) => [c.text, c.author])).toEqual([['a', 'lunaris'], ['b', 'lunaris']])
    ed.commands.undo()
    expect(collectComments(ed.state.doc)).toEqual([])
    ed.commands.redo()
    deleteComments(ed, ids)
    expect(collectComments(ed.state.doc)).toEqual([])
  })

  it('round-trips through the saved JSON', () => {
    const ed = makeEditor()
    const id = addCommentAt(ed, 9, 13, { text: 'kept' })!
    const json = ed.getJSON()
    ed.destroy()
    editor = new Editor({ extensions: manuscriptSchema, content: json })
    expect(collectComments(editor.state.doc)).toMatchObject([{ id, text: 'kept' }])
  })

  it('stays out of pasted HTML', () => {
    const ed = makeEditor()
    addCommentAt(ed, 9, 13, { text: 'secret' })
    expect(ed.getHTML()).not.toContain('secret')
  })
})

describe('stackCards', () => {
  it('keeps cards level with their passages unless they would overlap', () => {
    expect(stackCards([0, 200], [50, 50])).toEqual([0, 200])
    expect(stackCards([0, 20, 30], [50, 40, 10])).toEqual([0, 58, 106])
  })
})
