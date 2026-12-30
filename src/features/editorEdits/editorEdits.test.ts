// @vitest-environment happy-dom
import { Editor } from '@tiptap/core'
import type { JSONContent } from '@tiptap/react'
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Chapter, EditorEdit, Project } from '@/domain/types'
import { insertText } from '@/features/betaReaders/trackedChanges'
import { readReturnedDocx } from '@/features/betaReaders/readReturned'
import { editorBridge } from '@/features/editor/editorBridge'
import { manuscriptSchema } from '@/features/editor/schema'
import { buildManuscript, chapterBookmark } from '@/features/export/manuscript'
import { loadDocxOptions } from '@/features/export/options'
import { toDocx } from '@/features/export/writers/docx'
import { keepLive } from '@/features/project/history'
import { useProjectStore } from '@/features/project/projectStore'
import { createProjectFromTemplate } from '@/features/project/templates'
import { smallStory } from '@/testing/smallStory'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useSnapshotStore } from '@/features/snapshots/snapshotStore'
import { withEdits } from './applyEdit'
import { EditorEdits, placedEdits } from './editsExtension'
import { quoteOf } from './findEdit'
import { decided, editsFor, waiting, waitingByChapter } from './review'
import { acceptEdits, acceptWholeBook, BEFORE_EDITS, followHistory, placeWaiting, rejectEdits, startReview, takeBack } from './reviewActions'
import { useReviewStore } from './reviewStore'

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
const BY = 'w:id="9" w:author="Edith" w:date="2026-12-01T09:00:00Z"'

const t = (text: string, props = '') => `<w:r>${props && `<w:rPr>${props}</w:rPr>`}<w:t xml:space="preserve">${text}</w:t></w:r>`
const ins = (text: string, props = '', by = BY) => `<w:ins ${by}>${t(text, props)}</w:ins>`
const del = (text: string, by = BY) => `<w:del ${by}><w:r><w:delText xml:space="preserve">${text}</w:delText></w:r></w:del>`
/** A paragraph; `mark` says its end was put in or taken out. */
const p = (inner: string, mark?: 'ins' | 'del') => `<w:p>${mark ? `<w:pPr><w:rPr><w:${mark} ${BY}/></w:rPr></w:pPr>` : ''}${inner}</w:p>`
const heading = (inner: string, id = 'c1') => `<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:bookmarkStart w:id="1" w:name="${chapterBookmark(id)}"/>${inner}<w:bookmarkEnd w:id="1"/></w:p>`
const read = (body: string, more: Record<string, Uint8Array> = {}) =>
  readReturnedDocx(zipSync({ 'word/document.xml': strToU8(`<?xml version="1.0"?><w:document ${W}><w:body>${body}</w:body></w:document>`), ...more }), 'back.docx')

const para = (...texts: string[]): JSONContent => ({ type: 'paragraph', content: texts.filter(Boolean).map((text) => ({ type: 'text', text })) })
const chapter = (id: string, title: string, ...content: JSONContent[]): Chapter => ({ id, title, synopsis: '', status: 'draft', content: { type: 'doc', content }, wordCount: 0 })
const book = (...chapters: Chapter[]): Pick<Project, 'chapters' | 'chapterOrder'> => ({ chapterOrder: chapters.map((c) => c.id), chapters: Object.fromEntries(chapters.map((c) => [c.id, c])) })

/** A chapter's blocks as text, scene breaks as "---". */
const lines = (content: JSONContent) => (content.content ?? []).map((n) => (n.type === 'horizontalRule' ? '---' : (n.content ?? []).map((c) => (c.type === 'hardBreak' ? '/' : c.text)).join('')))
/** What a returned chapter's body does to the chapter it was sent as. */
function made(sent: JSONContent[], body: string): { edits: EditorEdit[]; result: string[]; content: JSONContent } {
  const ch = chapter('c1', 'One', ...sent)
  const { edits } = editsFor(book(ch), read(heading(t('One')) + body))
  const { content, made: done } = withEdits(ch.content, edits)
  expect(done).toHaveLength(edits.length)
  return { edits, result: lines(content), content }
}

describe('reading tracked changes', () => {
  it('reads words put in and taken out, with the paragraphs as they were sent', () => {
    const file = read(heading(t('One')) + p(t('Mira left at ') + del('dawn') + ins('dusk') + t('.')))
    expect(file.chapters[0].paragraphs).toEqual(['One', 'Mira left at dawn.'])
    expect(file.edits).toEqual([{ author: 'Edith', date: '2026-12-01T09:00:00Z', chapter: 0, start: { para: 1, offset: 13 }, end: { para: 1, offset: 17 }, quote: 'dawn', insert: [[{ text: 'dusk' }]] }])
  })

  it('takes a change inside a word as the whole word', () => {
    const { edits } = read(heading(t('One')) + p(t('The colo') + del('u') + t('r of it.')))
    expect(edits).toMatchObject([{ quote: 'colour', insert: [[{ text: 'color' }]] }])
  })

  it('leaves out what was put in and taken out again, and words changed to themselves', () => {
    const { edits } = read(heading(t('One')) + p(t('Go ') + `<w:ins ${BY}>${del('now')}</w:ins>` + t('home ') + del('soon') + ins('soon') + t('.')))
    expect(edits).toEqual([])
  })

  it('keeps two people’s changes apart', () => {
    const { edits } = read(heading(t('One')) + p(t('Go ') + ins('straight ') + ins('back ', '', 'w:id="3" w:author="Bo"') + t('home.')))
    expect(edits.map((e) => [e.author, insertText(e.insert)])).toEqual([['Edith', 'straight '], ['Bo', 'back ']])
  })

  it('says when formatting or footnotes were changed too', () => {
    const file = read(heading(t('One')) + p(t('Go', `<w:b/><w:rPrChange ${BY}/>`)), { 'word/footnotes.xml': strToU8(`<w:footnotes ${W}>${ins('x')}</w:footnotes>`) })
    expect(file.leftOut).toEqual({ formatting: true, footnotes: true })
    expect(file.edits).toEqual([])
  })
})

describe('matching changes to the book', () => {
  it('sets title changes and changes elsewhere apart', () => {
    const file = read(p(t('Hollowmere') + ins(' Rising')) + heading(t('The ') + del('Marsh') + ins('Fen')) + p(t('Go ') + ins('now')) + heading(t('Gone'), 'zz') + p(ins('x') + t(' y')))
    const found = editsFor(book(chapter('c1', 'The Marsh', para('Go '))), file)
    expect(found.titles).toEqual([{ chapterId: 'c1', to: 'The Fen' }])
    expect(found.edits).toHaveLength(1)
    expect(found.elsewhere).toBe(2)
  })

  it('knows changes it already has', () => {
    const file = read(heading(t('One')) + p(t('Go ') + ins('now')))
    const b = book(chapter('c1', 'One', para('Go ')))
    const { edits } = editsFor(b, file)
    expect(editsFor({ ...b, editorEdits: decided(edits, [edits[0].id], 'rejected') }, file)).toMatchObject({ edits: [], known: 1 })
  })
})

describe('making changes', () => {
  it('splits, joins, adds and removes paragraphs', () => {
    expect(made([para('One two.')], p(t('One.'.slice(0, 3)), 'ins') + p(t(' two.'))).result).toEqual(['One', ' two.'])
    expect(made([para('First.'), para('Second.')], p(t('First.') + ins(' '), 'del') + p(t('Second.'))).result).toEqual(['First. Second.'])
    expect(made([para('First.'), para('Second.')], p(t('First.')) + p(ins('New one.'), 'ins') + p(t('Second.'))).result).toEqual(['First.', 'New one.', 'Second.'])
    expect(made([para('First.'), para('Second.'), para('Third.')], p(t('First.')) + p(del('Second.'), 'del') + p(t('Third.'))).result).toEqual(['First.', 'Third.'])
  })

  it('adds a paragraph at the end, and takes the last one out', () => {
    expect(made([para('First.')], p(t('First.'), 'ins') + p(ins('Last.'))).result).toEqual(['First.', 'Last.'])
    expect(made([para('First.')], p(t('First.')) + p(ins('More.'), 'ins') + p(ins('Last.'), 'ins')).result).toEqual(['First.', 'More.', 'Last.'])
    expect(made([para('First.')], p(t('First.')) + p(ins('Last.'))).result).toEqual(['First.', 'Last.'])
    expect(made([para('First.'), para('Second.')], p(t('First.')) + p(del('Second.'), 'del')).result).toEqual(['First.'])
  })

  it('makes "* * *" a scene break, and takes one out', () => {
    const hr: JSONContent = { type: 'horizontalRule' }
    expect(made([para('First.'), para('Second.')], p(t('First.')) + p(ins('* * *'), 'ins') + p(t('Second.'))).result).toEqual(['First.', '---', 'Second.'])
    expect(made([para('First.'), hr, para('Second.')], p(t('First.')) + p(del('* * *'), 'del') + p(t('Second.'))).result).toEqual(['First.', 'Second.'])
  })

  it('keeps the editor’s formatting, and a comment on the words replaced', () => {
    const comment = { type: 'comment', attrs: { id: 'k1', text: 'Hm' } }
    const sent: JSONContent = { type: 'paragraph', content: [{ type: 'text', text: 'Go ' }, { type: 'text', text: 'home', marks: [comment] }, { type: 'text', text: ' now.' }] }
    const { content } = made([sent], p(t('Go ') + del('home') + ins('away', '<w:i/>') + t(' now.')))
    const word = content.content![0].content!.find((n) => n.text === 'away')!
    expect(word.marks!.map((m) => m.type).sort()).toEqual(['comment', 'italic'])
  })
})

describe('finding changes in a chapter that has moved on', () => {
  const sent = [para('Mira left at dawn.'), para('Rain fell over the grey marsh all day.'), para('Mira left at dawn.')]
  const body = p(t('Mira left at dawn.')) + p(t('Rain fell over the ') + del('grey') + ins('brown') + t(' marsh all ') + ins('that ') + t('day.')) + p(t('Mira left at ') + del('dawn') + ins('dusk') + t('.'))
  const found = () => editsFor(book(chapter('c1', 'One', ...sent)), read(heading(t('One')) + body)).edits

  it('finds the right one of two paragraphs that read the same', () => {
    expect(lines(withEdits({ type: 'doc', content: sent }, found()).content)).toEqual(['Mira left at dawn.', 'Rain fell over the brown marsh all that day.', 'Mira left at dusk.'])
  })

  it('finds its words in a paragraph that was rewritten round them', () => {
    const now = { type: 'doc', content: [para('A new start.'), para('Soft rain fell over the grey marsh for all day.')] }
    const { content, made: done } = withEdits(now, found().slice(0, 2))
    expect(done).toHaveLength(2)
    expect(lines(content)[1]).toBe('Soft rain fell over the brown marsh for all that day.')
  })

  it('leaves alone a change whose words are gone', () => {
    const now = { type: 'doc', content: [para('Rain fell over the dead marsh all day.')] }
    const { content, made: done } = withEdits(now, found().slice(0, 1))
    expect(done).toEqual([])
    expect(lines(content)).toEqual(['Rain fell over the dead marsh all day.'])
  })
})

describe('the copy for an editor', () => {
  it('has Track Changes on, no lock, and comes back to the right places', async () => {
    const project = smallStory('Hollowmere', 'Ana')
    const file = await toDocx(buildManuscript(project, { includeTitles: true, notes: 'foot' }), loadDocxOptions(), { forEditor: true })
    const files = unzipSync(file.data as Uint8Array)
    const settings = strFromU8(files['word/settings.xml'])
    expect(settings).toContain('<w:trackRevisions')
    expect(settings).not.toContain('documentProtection')
    // Every paragraph of the book is found again from the copy as it went out.
    const back = readReturnedDocx(file.data as Uint8Array, 'same.docx')
    expect(back.edits).toEqual([])
    expect(back.chapters.map((c) => c.bookmark)).toEqual(project.chapterOrder.map(chapterBookmark))
  })
})

describe('the review', () => {
  let editor: Editor | undefined
  const store = () => useProjectStore.getState()
  const text = () => editor!.state.doc.textContent

  beforeEach(async () => {
    editor?.destroy()
    editor = undefined
    editorBridge.register(null)
    localStorage.clear()
    useReviewStore.setState({ open: false, pending: null, activeId: null, last: null })
    useSnapshotStore.setState({ byChapter: {} })
    const project = createProjectFromTemplate('blank', 'Book', 'Ana')
    await store().createProject({ ...project, ...book(chapter('c1', 'One', para('Mira left at dawn.')), chapter('c2', 'Two', para('Ash fell.'))) }, 'localStorage')
    useWorkspaceStore.setState({ view: 'outline' })
    const file = read(heading(t('One')) + p(ins('Young ') + t('Mira left at ') + del('dawn') + ins('dusk') + t('.')) + heading(t('Two'), 'c2') + p(t('Ash ') + ins('softly ') + t('fell.')))
    useReviewStore.setState({ pending: { fileName: 'back.docx', file } })
    await startReview()
  })

  const mount = () => {
    const { project } = store()
    editor = new Editor({ extensions: [...manuscriptSchema, EditorEdits], content: project.chapters.c1.content })
    editor.on('transaction', ({ transaction }) => followHistory(editor!, transaction))
    const place = () => placeWaiting(editor!, waiting(store().project, 'c1'))
    place()
    return { place }
  }

  it('starts at the first chapter with changes', () => {
    expect(useWorkspaceStore.getState()).toMatchObject({ view: 'write', activeChapterId: 'c1' })
    expect(waitingByChapter(store().project)).toEqual([{ chapterId: 'c1', count: 2 }, { chapterId: 'c2', count: 1 }])
    expect(quoteOf(waiting(store().project)[1])).toBe('dawn')
  })

  it('shows changes without making them, and follows the text', () => {
    mount()
    expect(text()).toBe('Mira left at dawn.')
    expect(editor!.view.dom.querySelector('.editor-edit-del')?.textContent).toBe('dawn')
    expect(editor!.view.dom.querySelectorAll('.editor-edit-ins')).toHaveLength(2)
    editor!.commands.insertContentAt(6, 'had ')
    const at = placedEdits(editor!.state)[1]
    expect(editor!.state.doc.textBetween(at.from, at.to)).toBe('dawn')
    editor!.commands.insertContentAt(at.from + 2, 'xx')
    expect(placedEdits(editor!.state)).toHaveLength(1)
  })

  it('accepts, undoes, redoes and rejects', () => {
    const { place } = mount()
    const [first, second] = waiting(store().project, 'c1').map((e) => e.id)
    acceptEdits(editor!, [second])
    expect(text()).toBe('Mira left at dusk.')
    expect(waiting(store().project, 'c1')).toHaveLength(1)
    editor!.commands.undo()
    expect(text()).toBe('Mira left at dawn.')
    expect(waiting(store().project, 'c1')).toHaveLength(2)
    editor!.commands.redo()
    expect(waiting(store().project, 'c1')).toHaveLength(1)
    place()
    rejectEdits([first])
    expect(waiting(store().project, 'c1')).toHaveLength(0)
    takeBack(editor!)
    expect(waiting(store().project, 'c1').map((e) => e.id)).toEqual([first])
    expect(text()).toBe('Mira left at dusk.')
  })

  it('accepts a chapter’s changes as one undo step, and takes that back', () => {
    mount()
    acceptEdits(editor!, placedEdits(editor!.state).map((e) => e.id))
    expect(text()).toBe('Young Mira left at dusk.')
    takeBack(editor!)
    expect(text()).toBe('Mira left at dawn.')
    expect(waiting(store().project, 'c1')).toHaveLength(2)
  })

  it('accepts the whole book, with a snapshot of each chapter', async () => {
    useWorkspaceStore.setState({ view: 'outline' })
    expect(await acceptWholeBook()).toBe(3)
    const { chapters } = store().project
    expect([lines(chapters.c1.content), lines(chapters.c2.content)]).toEqual([['Young Mira left at dusk.'], ['Ash softly fell.']])
    expect(useSnapshotStore.getState().byChapter.c2.map((s) => s.label)).toContain(BEFORE_EDITS)
    expect(waiting(store().project)).toEqual([])
  })

  it('keeps decisions when the project is undone', () => {
    const { project } = store()
    const live = { ...project, editorEdits: decided(project.editorEdits!, [project.editorEdits![0].id], 'accepted') }
    expect(keepLive(project, live).editorEdits).toBe(live.editorEdits)
  })
})
