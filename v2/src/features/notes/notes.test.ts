// @vitest-environment happy-dom
import { Editor, type JSONContent } from '@tiptap/core'
import { afterEach, describe, expect, it } from 'vitest'
import { manuscriptSchema } from '@/features/editor/schema'
import { countWords, docToText } from '@/lib/text/words'
import { findNote, insertNote, removeNote, saveNote } from './noteNode'
import { useNoteEditorStore } from './noteEditorStore'
import { cleanNoteText, notesOf, noteTip } from './notes'

const t = (text: string) => ({ type: 'text', text })
const note = (id: string, text: string) => ({ type: 'footnote', attrs: { id, text } })
const doc = (...paragraphs: JSONContent[][]): JSONContent => ({ type: 'doc', content: paragraphs.map((content) => ({ type: 'paragraph', content })) })

let editor: Editor | null = null
const make = (content: JSONContent) => (editor = new Editor({ extensions: manuscriptSchema, content }))
// The helpers take TipTap React's editor type, which is core's.
const ed = () => editor as unknown as Parameters<typeof insertNote>[0]
const noteTexts = () => notesOf(editor!.getJSON()).map((n) => n.text)

afterEach(() => {
  editor?.destroy()
  editor = null
  useNoteEditorStore.getState().close()
})

describe('notes in chapter content', () => {
  it('numbers notes in reading order, quotes included', () => {
    const content: JSONContent = {
      type: 'doc',
      content: [
        { type: 'paragraph', content: [t('One'), note('a', 'First.')] },
        { type: 'blockquote', content: [{ type: 'paragraph', content: [t('Two'), note('b', 'Second.')] }] },
        { type: 'paragraph', content: [note('c', '')] },
      ],
    }
    expect(notesOf(content)).toEqual([{ id: 'a', text: 'First.', n: 1 }, { id: 'b', text: 'Second.', n: 2 }, { id: 'c', text: '', n: 3 }])
    expect(notesOf(undefined)).toEqual([])
  })

  it('tidies note text and writes its tooltip', () => {
    expect(cleanNoteText('  A note,\n  on two lines. ')).toBe('A note, on two lines.')
    expect(noteTip(2, '')).toBe('Note 2 (empty)')
    expect(noteTip(1, 'Short.')).toBe('1. Short.')
    expect(noteTip(3, 'x'.repeat(20), 10)).toBe(`3. ${'x'.repeat(9)}…`)
  })

  it("keeps a note's text out of the prose and its word count", () => {
    const content = doc([t('Rain'), note('a', 'Three more words.'), t(' fell.')])
    expect(docToText(content)).toBe('Rain fell.\n')
    make(content)
    expect(editor!.getText()).toBe('Rain fell.')
    expect(countWords(editor!.getText())).toBe(2)
  })

  it('shows each note as its number, with the note as the tooltip', () => {
    make(doc([t('One'), note('a', 'First.')], [t('Two'), note('b', '')]))
    const marks = [...editor!.view.dom.querySelectorAll('sup.note-ref')]
    expect(marks.map((m) => m.getAttribute('data-n'))).toEqual(['1', '2'])
    expect(marks.map((m) => m.getAttribute('data-tip'))).toEqual(['1. First.', 'Note 2 (empty)'])
  })
})

describe('writing notes', () => {
  it('adds a note at the cursor; saving it is one undo step', () => {
    make(doc([t('Rain fell.')]))
    editor!.commands.setTextSelection(5)
    expect(insertNote(ed())).toBe(true)
    const { id, fresh } = useNoteEditorStore.getState()
    expect(fresh).toBe(true)
    expect(findNote(editor!.state.doc, id!)?.pos).toBe(5)
    saveNote(ed(), id!, 'From the north.', true)
    expect(noteTexts()).toEqual(['From the north.'])
    expect(editor!.state.selection.from).toBe(6) // the cursor after the note, not on it
    editor!.commands.undo()
    expect(noteTexts()).toEqual([])
    expect(editor!.getText()).toBe('Rain fell.')
  })

  it('takes a new note away again when it is left empty, with nothing to undo', () => {
    make(doc([t('Rain fell.')]))
    insertNote(ed())
    saveNote(ed(), useNoteEditorStore.getState().id!, '', true)
    expect(noteTexts()).toEqual([])
    expect(editor!.can().undo()).toBe(false)
  })

  it('changes, empties and deletes a note, each undoable', () => {
    make(doc([t('A'), note('fn_1', 'Old.'), t('B'), note('fn_2', 'Other.')]))
    saveNote(ed(), 'fn_1', 'New.')
    expect(noteTexts()).toEqual(['New.', 'Other.'])
    editor!.commands.undo()
    expect(noteTexts()).toEqual(['Old.', 'Other.'])
    saveNote(ed(), 'fn_1', '')
    expect(noteTexts()).toEqual(['Other.'])
    removeNote(ed(), 'fn_2')
    expect(noteTexts()).toEqual([])
    expect(editor!.getText()).toBe('AB')
  })

  it('gives a pasted copy of a note its own id', () => {
    make(doc([t('A'), note('fn_1', 'Copied.')]))
    editor!.commands.insertContentAt(1, note('fn_1', 'Copied.'))
    const ids = notesOf(editor!.getJSON()).map((n) => n.id)
    expect(ids).toHaveLength(2)
    expect(new Set(ids).size).toBe(2)
    expect(ids).toContain('fn_1')
  })

  it("won't add a note inside a code block", () => {
    make({ type: 'doc', content: [{ type: 'codeBlock', content: [t('x = 1')] }] })
    editor!.commands.setTextSelection(2)
    expect(insertNote(ed())).toBe(false)
    expect(useNoteEditorStore.getState().id).toBeNull()
  })
})
