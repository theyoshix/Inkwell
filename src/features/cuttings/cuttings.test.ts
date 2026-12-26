// @vitest-environment happy-dom
import { Editor } from '@tiptap/core'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cuttingsOf, isBack, mergeCuttings, shownCuttings } from './cuttings'
import type { Cutting } from '@/domain/types'
import { editorBridge } from '@/features/editor/editorBridge'
import { manuscriptSchema } from '@/features/editor/schema'
import { createProjectFromTemplate } from '@/features/project/templates'
import { emptyHistory } from '@/features/project/history'
import { fromBackup } from '@/features/project/backups'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { clearCuttings, cutPassage, putBack } from './cuttingsActions'
import { useCuttingsStore } from './cuttingsStore'

let editor: Editor
let chapterId: string
const store = () => useProjectStore.getState()
const cuts = () => cuttingsOf(store().project)
const html = () => editor.getHTML()
/** Select the first place some words are (across paragraphs too, given the last words). */
const select = (first: string, last = first) => {
  let from = -1
  let to = -1
  editor.state.doc.descendants((node, pos) => {
    if (!node.isText) return
    const a = node.text!.indexOf(first)
    const b = node.text!.indexOf(last)
    if (from < 0 && a >= 0) from = pos + a
    if (b >= 0) to = pos + b + last.length
  })
  editor.commands.setTextSelection({ from, to })
}
const caret = (after: string) => {
  select(after)
  editor.commands.setTextSelection(editor.state.selection.to)
}

beforeEach(() => {
  const project = createProjectFromTemplate('blank', 'Book', '')
  chapterId = project.chapterOrder[0]
  useProjectStore.setState({ project, history: emptyHistory(), location: null })
  useWorkspaceStore.setState({ activeChapterId: chapterId, view: 'write' })
  useCuttingsStore.setState({ open: false, query: '' })
  editor = new Editor({
    extensions: manuscriptSchema,
    content: '<p>The rain fell <em>hard</em> on the roof.</p><p>Voss waited by the lantern until dawn came.</p><p>Nobody spoke.</p>',
    onUpdate: ({ editor }) => store().updateChapter(chapterId, { content: editor.getJSON() }),
  })
  store().updateChapter(chapterId, { content: editor.getJSON() })
  editorBridge.register(editor)
})
afterEach(() => {
  editorBridge.register(null)
  editor.destroy()
})

describe('cutting a passage', () => {
  it('takes words out of a sentence, formatting and all, leaving one space', () => {
    select(' fell ', 'hard')
    expect(cutPassage()).toBe(true)
    expect(html()).toContain('<p>The rain on the roof.</p>')
    expect(cuts()).toMatchObject([{ text: 'fell hard', inline: true, chapterId, chapterTitle: 'Chapter 1' }])
    expect(cuts()[0].content.at(-1)).toMatchObject({ text: 'hard', marks: [{ type: 'italic' }] })
  })

  it('takes whole paragraphs without leaving an empty one', () => {
    select('Voss waited by the lantern until dawn came.')
    cutPassage()
    expect(html()).toBe('<p>The rain fell <em>hard</em> on the roof.</p><p>Nobody spoke.</p>')
    expect(cuts()[0].inline).toBeUndefined()
  })

  it('takes the whole chapter', () => {
    editor.commands.selectAll()
    cutPassage()
    expect(editor.getText().trim()).toBe('')
    expect(cuts()[0].text).toBe('The rain fell hard on the roof.\nVoss waited by the lantern until dawn came.\nNobody spoke.')
  })

  it('does nothing without words selected', () => {
    editor.commands.setTextSelection(3)
    expect(cutPassage()).toBe(false)
    expect(cuts()).toEqual([])
  })

  it('opens the drawer for the first one only', () => {
    select('hard')
    cutPassage()
    expect(useCuttingsStore.getState().open).toBe(true)
    useCuttingsStore.getState().close()
    select('Nobody')
    cutPassage()
    expect(useCuttingsStore.getState().open).toBe(false)
  })
})

describe('putting one back', () => {
  it('puts words among the words, spaced and formatted, and keeps its cutting marked', () => {
    select('fell', 'hard')
    cutPassage()
    caret('Nobody')
    expect(putBack(cuts()[0])).toBe(true)
    expect(html()).toContain('<p>Nobody fell <em>hard</em> spoke.</p>')
    expect(isBack(store().project, cuts()[0])).toBe(true)
    expect(editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to)).toBe('fell hard')
  })

  it('puts paragraphs between paragraphs, never splitting one', () => {
    select('Voss waited by the lantern until dawn came.')
    cutPassage()
    caret('The rain')
    putBack(cuts()[0])
    expect(html()).toBe('<p>The rain fell <em>hard</em> on the roof.</p><p>Voss waited by the lantern until dawn came.</p><p>Nobody spoke.</p>')
    editor.commands.undo()
    editor.commands.setTextSelection(1)
    putBack(cuts()[0])
    expect(html()).toMatch(/^<p>Voss/)
  })

  it('leaves what was selected alone', () => {
    select('hard')
    cutPassage()
    select('Nobody')
    putBack(cuts()[0])
    expect(html()).toContain('Nobody <em>hard</em> spoke.')
  })
})

describe('never losing one', () => {
  it('undoing on the page brings the words back; the drawer keeps its copy, as back in the book', () => {
    select('Voss waited by the lantern until dawn came.')
    cutPassage()
    expect(shownCuttings(store().project).out).toHaveLength(1)
    editor.commands.undo()
    expect(html()).toContain('Voss waited')
    expect(shownCuttings(store().project)).toMatchObject({ out: [], back: [{ id: cuts()[0].id }] })
  })

  it('undoing a put-back leaves it in the drawer', () => {
    select('Nobody')
    cutPassage()
    caret('rain')
    putBack(cuts()[0])
    editor.commands.undo()
    expect(html()).not.toContain('Nobody')
    // Not in the book, so not among those Clear takes off the list.
    expect(shownCuttings(store().project)).toMatchObject({ out: [{ id: cuts()[0].id }], back: [] })
  })

  it('one put back and then edited still counts as back, while a sentence of it is there', () => {
    editor.commands.setContent('<p>One.</p><p>Voss waited by the lantern until dawn. The gulls had long since gone to sleep.</p>', { emitUpdate: true })
    select('Voss waited by the lantern until dawn. The gulls had long since gone to sleep.')
    cutPassage()
    caret('One.')
    putBack(cuts()[0])
    select('Voss waited by')
    editor.commands.insertContent('Voss sat beside')
    expect(isBack(store().project, cuts()[0])).toBe(true)
    editor.commands.setContent('<p>One.</p>', { emitUpdate: true })
    expect(isBack(store().project, cuts()[0])).toBe(false)
  })

  it('undoing something from before the cut keeps it; undoing its deletion brings it back; redo deletes again', () => {
    store().addNote('A note')
    select('Nobody')
    cutPassage()
    store().undo()
    expect(cuts()).toHaveLength(1)
    clearCuttings([cuts()[0].id])
    expect(cuts()).toHaveLength(0)
    store().undo()
    expect(cuts()).toHaveLength(1)
    store().redo()
    expect(cuts()).toHaveLength(0)
  })

  it('a redo from before the cut is let go, not allowed to lose it', () => {
    store().addNote('A note')
    store().undo()
    select('Nobody')
    cutPassage()
    expect(store().redo()).toBe(false)
    expect(cuts()).toHaveLength(1)
  })

  it('restoring a backup keeps those cut since', () => {
    const backup = store().project
    select('Nobody')
    cutPassage()
    expect(cuttingsOf(fromBackup(backup, store().project))).toHaveLength(1)
  })
})

describe('the list', () => {
  const cutting = (id: string, cut: string, more: Partial<Cutting> = {}): Cutting => ({ id, content: [], text: id, chapterId, chapterTitle: 'Gone', cut, ...more })

  it('merges by id, in the order cut, as they are now', () => {
    const a = cutting('a', '2026-01-01')
    const b = cutting('b', '2026-01-02')
    expect(mergeCuttings([a, b], [{ ...b, putBackIn: 'x' }])).toEqual([a, { ...b, putBackIn: 'x' }])
    expect(mergeCuttings(undefined, [a])).toEqual([a])
  })

  it('searches the words and the chapter, newest first', () => {
    const project = { chapters: {}, cuttings: [cutting('rain', '1'), cutting('sun', '2')] }
    expect(shownCuttings(project).out.map((c) => c.id)).toEqual(['sun', 'rain'])
    expect(shownCuttings(project, 'RAI').out.map((c) => c.id)).toEqual(['rain'])
    expect(shownCuttings(project, 'gone').out).toHaveLength(2)
  })

  it("doesn't take a short passage's words turning up for its return", () => {
    expect(isBack(store().project, cutting('rain', '1'))).toBe(false)
  })
})
