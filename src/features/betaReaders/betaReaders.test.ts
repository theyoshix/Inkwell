// @vitest-environment happy-dom
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { beforeEach, describe, expect, it } from 'vitest'
import type { JSONContent } from '@tiptap/react'
import type { Chapter, Project } from '@/domain/types'
import { buildManuscript, chapterBookmark } from '@/features/export/manuscript'
import { READING_COPY } from '@/features/export/options'
import { toDocx } from '@/features/export/writers/docx'
import { useProjectStore } from '@/features/project/projectStore'
import { createProjectFromTemplate } from '@/features/project/templates'
import { useSnapshotStore } from '@/features/snapshots/snapshotStore'
import { readerOf } from '@/features/comments/commentMark'
import { addReaderComments, BEFORE_COMMENTS, namesOf, readReturnedCopy, useBetaReadersStore } from './betaReadersStore'
import { placeComments, withComments } from './placeComments'
import { readReturnedDocx } from './readComments'

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml"'

const para = (...texts: string[]): JSONContent => ({ type: 'paragraph', content: texts.map((text) => ({ type: 'text', text })) })

const chapter = (id: string, title: string, ...paragraphs: JSONContent[]): Chapter => ({
  id,
  title,
  synopsis: '',
  status: 'draft',
  content: { type: 'doc', content: paragraphs },
  wordCount: 0,
})

const book = (...chapters: Chapter[]): Pick<Project, 'chapters' | 'chapterOrder'> => ({
  chapterOrder: chapters.map((c) => c.id),
  chapters: Object.fromEntries(chapters.map((c) => [c.id, c])),
})

/** A comment's XML in comments.xml. */
const commentXml = (id: number, author: string, text: string, paraId: string) =>
  `<w:comment w:id="${id}" w:author="${author}" w:date="2026-11-20T10:00:00Z"><w:p w14:paraId="${paraId}"><w:r><w:t>${text}</w:t></w:r></w:p></w:comment>`

/** A .docx made of a body, comments and (optionally) which comment answers which. */
function docx(body: string, comments: string, extended = ''): Uint8Array {
  return zipSync({
    'word/document.xml': strToU8(`<?xml version="1.0"?><w:document ${W}><w:body>${body}</w:body></w:document>`),
    'word/comments.xml': strToU8(`<?xml version="1.0"?><w:comments ${W}>${comments}</w:comments>`),
    ...(extended && { 'word/commentsExtended.xml': strToU8(`<?xml version="1.0"?><w15:commentsEx ${W}>${extended}</w15:commentsEx>`) }),
  })
}

const heading = (title: string, bookmark?: string) =>
  `<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr>${bookmark ? `<w:bookmarkStart w:id="1" w:name="${bookmark}"/>` : ''}<w:r><w:t>${title}</w:t></w:r>${bookmark ? '<w:bookmarkEnd w:id="1"/>' : ''}</w:p>`
const run = (text: string) => `<w:r><w:t xml:space="preserve">${text}</w:t></w:r>`

/** Every comment mark in a chapter's text: its words and attrs. */
function commentsOn(content: JSONContent): { words: string; attrs: Record<string, unknown> }[] {
  const found: { words: string; attrs: Record<string, unknown> }[] = []
  const walk = (node: JSONContent) => {
    const mark = node.marks?.find((m) => m.type === 'comment')
    if (mark && node.text) {
      const last = found.at(-1)
      if (last && last.attrs.id === mark.attrs?.id) last.words += node.text
      else found.push({ words: node.text, attrs: mark.attrs ?? {} })
    }
    for (const child of node.content ?? []) walk(child)
  }
  walk(content)
  return found
}

describe('the readers’ copy', () => {
  it('is locked for comments, with each chapter’s title bookmarked, and its comments come back to their passages', async () => {
    const project = createProjectFromTemplate('blank', 'Hollowmere', 'Ana')
    const id = project.chapterOrder[0]
    project.chapters[id] = chapter(id, 'The Marsh', para('Mira left at dawn.'), para('Ash fell on the ', 'water'), para('Mira left at dawn.'))
    const file = await toDocx(buildManuscript(project, { includeTitles: true, notes: 'foot' }), READING_COPY, { forReaders: true })
    const files = unzipSync(file.data as Uint8Array)
    expect(strFromU8(files['word/settings.xml'])).toMatch(/<w:documentProtection[^>]*w:edit="comments"/)
    let xml = strFromU8(files['word/document.xml'])
    expect(xml).toContain(`w:name="${chapterBookmark(id)}"`)

    // A reader comments on "at dawn" in the second "Mira left at dawn." (Word splits the run).
    const at = xml.lastIndexOf('Mira left at dawn.</w:t></w:r>')
    xml =
      xml.slice(0, at) +
      'Mira left </w:t></w:r><w:commentRangeStart w:id="7"/><w:r><w:t>at dawn</w:t></w:r><w:commentRangeEnd w:id="7"/><w:r><w:commentReference w:id="7"/></w:r><w:r><w:t>.</w:t></w:r>' +
      xml.slice(at + 'Mira left at dawn.</w:t></w:r>'.length)
    files['word/document.xml'] = strToU8(xml)
    files['word/comments.xml'] = strToU8(`<?xml version="1.0"?><w:comments ${W}>${commentXml(7, 'Sam', 'Which dawn?', '0A')}</w:comments>`)
    const returned = readReturnedDocx(zipSync(files), 'back.docx')
    expect(returned.comments).toMatchObject([{ author: 'Sam', text: 'Which dawn?', quote: 'at dawn', chapter: 0 }])

    // The chapter was renamed and a paragraph added before; the bookmark and the words still find it.
    const now = { ...project.chapters[id], title: 'Marshes' }
    now.content = { type: 'doc', content: [para('New opening.'), ...project.chapters[id].content.content!] }
    const { placed, unplaced } = placeComments(book(now), returned)
    expect(unplaced).toEqual([])
    expect(placed).toMatchObject([{ chapterId: id, exact: true }])
    const marked = commentsOn(withComments(now.content, placed))
    expect(marked).toHaveLength(1)
    expect(marked[0].words).toBe('at dawn')
    expect(marked[0].attrs).toMatchObject({ text: 'Which dawn?', author: 'reader:Sam', resolved: false, created: '2026-11-20T10:00:00.000Z' })
    // The second occurrence: the first paragraph has no comment.
    const out = withComments(now.content, placed)
    expect(commentsOn({ type: 'doc', content: [out.content![1]] })).toEqual([])
  })
})

describe('reading a returned copy', () => {
  it('joins replies to the comment they answer, and reads done comments', () => {
    const body =
      heading('One', 'iw_c1') +
      `<w:p><w:commentRangeStart w:id="1"/>${run('Mira left.')}<w:commentRangeEnd w:id="1"/><w:r><w:commentReference w:id="1"/></w:r></w:p>`
    const comments = commentXml(1, 'Sam', 'Why?', 'AA') + commentXml(2, 'Jo', 'Agreed.', 'BB')
    const extended = '<w15:commentEx w15:paraId="AA" w15:done="1"/><w15:commentEx w15:paraId="BB" w15:paraIdParent="AA" w15:done="0"/>'
    const file = readReturnedDocx(docx(body, comments, extended), 'x.docx')
    expect(file.chapters).toEqual([{ bookmark: 'iw_c1', title: 'One', paragraphs: ['One', 'Mira left.'] }])
    expect(file.comments).toMatchObject([{ author: 'Sam', text: 'Why?\n\nJo: Agreed.', done: true, quote: 'Mira left.', start: { para: 1, offset: 0 }, end: { para: 1, offset: 10 } }])
  })

  it('reads paragraphs as they were sent: inserted text left out, deleted text kept', () => {
    const body =
      heading('One') +
      `<w:p>${run('Mira ')}<w:ins><w:r><w:t>quickly </w:t></w:r></w:ins><w:del><w:r><w:delText>left</w:delText></w:r></w:del><w:commentRangeStart w:id="3"/>${run(' at dawn')}<w:commentRangeEnd w:id="3"/>${run('.')}</w:p>`
    const file = readReturnedDocx(docx(body, commentXml(3, 'Sam', 'Nice', 'AA')), 'x.docx')
    expect(file.chapters[0]).toEqual({ bookmark: null, title: 'One', paragraphs: ['One', 'Mira left at dawn.'] })
    expect(file.comments[0]).toMatchObject({ quote: 'at dawn', start: { para: 1, offset: 9 }, end: { para: 1, offset: 17 } })
  })

  it('says when a file isn’t a Word document', () => {
    expect(() => readReturnedDocx(new Uint8Array([1, 2, 3]), 'notes.docx')).toThrow('“notes.docx” isn’t a Word document Inkwell can read.')
  })
})

describe('placing comments', () => {
  const one = chapter('c1', 'One', para('Mira left at dawn.'), para('Ash fell.'))
  const two = chapter('c2', 'Two', para('The water rose.'))

  it('finds a chapter by its title when the bookmark was lost, and puts a comment on a point on its word', () => {
    const body = heading('Two') + `<w:p>${run('The wa')}<w:r><w:commentReference w:id="4"/></w:r>${run('ter rose.')}</w:p>`
    const file = readReturnedDocx(docx(body, commentXml(4, 'Jo', 'Lovely', 'AA')), 'x.docx')
    const { placed } = placeComments(book(one, two), file)
    expect(placed).toMatchObject([{ chapterId: 'c2', exact: true }])
    expect(commentsOn(withComments(two.content, placed))[0].words).toBe('water')
  })

  it('finds a changed paragraph by the passage’s words, else puts the comment on the chapter’s first word quoting it', () => {
    const body =
      heading('One', chapterBookmark('c1')) +
      `<w:p>${run('Mira left at ')}<w:commentRangeStart w:id="1"/>${run('dawn')}<w:commentRangeEnd w:id="1"/>${run(', alone.')}</w:p>` +
      `<w:p><w:commentRangeStart w:id="2"/>${run('Gone now.')}<w:commentRangeEnd w:id="2"/></w:p>`
    const file = readReturnedDocx(docx(body, commentXml(1, 'Sam', 'Time?', 'AA') + commentXml(2, 'Sam', 'Cut?', 'BB')), 'x.docx')
    const { placed } = placeComments(book(one), file)
    expect(placed.map((p) => p.exact)).toEqual([true, false])
    const marked = commentsOn(withComments(one.content, placed))
    expect(marked.map((m) => [m.words, m.attrs.text])).toEqual([
      ['Mira', 'On “Gone now.”: Cut?'],
      ['dawn', 'Time?'],
    ])
  })

  it('leaves out comments on the title page or a chapter no longer in the book', () => {
    const body =
      `<w:p><w:commentRangeStart w:id="1"/>${run('Hollowmere')}<w:commentRangeEnd w:id="1"/></w:p>` +
      heading('Gone', 'iw_zz') +
      `<w:p><w:commentRangeStart w:id="2"/>${run('Words.')}<w:commentRangeEnd w:id="2"/></w:p>`
    const file = readReturnedDocx(docx(body, commentXml(1, 'Sam', 'Title?', 'AA') + commentXml(2, 'Sam', 'Hm', 'BB')), 'x.docx')
    expect(placeComments(book(one), file)).toMatchObject({ placed: [], unplaced: [{ text: 'Title?' }, { text: 'Hm' }] })
  })
})

describe('bringing comments back into the book', () => {
  beforeEach(async () => {
    localStorage.clear()
    useBetaReadersStore.setState({ open: false, pending: null })
    const project = createProjectFromTemplate('blank', 'Book', '')
    const id = project.chapterOrder[0]
    project.chapters[id] = { ...chapter(id, 'One', para('Mira left at dawn.')), wordCount: 4 }
    await useProjectStore.getState().createProject(project, 'localStorage')
  })

  it('adds them as readers’ comments, snapshotting the chapter first', async () => {
    const id = useProjectStore.getState().project.chapterOrder[0]
    const body = heading('One', chapterBookmark(id)) + `<w:p>${run('Mira left at ')}<w:commentRangeStart w:id="1"/>${run('dawn')}<w:commentRangeEnd w:id="1"/>${run('.')}</w:p>`
    useBetaReadersStore.setState({ pending: readReturnedCopy(docx(body, commentXml(1, 'Ana Ruiz', 'When?', 'AA')), 'back.docx') })
    expect(await addReaderComments()).toBe(1)
    const content = useProjectStore.getState().project.chapters[id].content
    const [comment] = commentsOn(content)
    expect(comment.words).toBe('dawn')
    expect(readerOf(String(comment.attrs.author))).toBe('Ana Ruiz')
    expect(useSnapshotStore.getState().byChapter[id].find((s) => s.label === BEFORE_COMMENTS)?.content).toEqual(chapter(id, 'One', para('Mira left at dawn.')).content)
    expect(useBetaReadersStore.getState().pending).toBeNull()
  })

  it('names readers', () => {
    expect(namesOf(['Sam'])).toBe('Sam')
    expect(namesOf(['Sam', 'Jo'])).toBe('Sam and Jo')
    expect(namesOf(['Sam', 'Jo', 'Ana'])).toBe('Sam, Jo and Ana')
  })
})
