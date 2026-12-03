/**
 * Reading a readers' copy that came back: the comments in it, who wrote them,
 * and exactly where (the chapter, the paragraph as it was sent, the
 * characters). Pure: bytes in, comments out.
 *
 * Chapters are found by the bookmark the readers' copy put on each title
 * (`iw_<chapter id>`), else by their Heading 1 titles (Google Docs drops
 * bookmarks). Text a reader inserted with tracked changes is left out and
 * text they deleted is kept, so paragraphs read as they were sent. Replies
 * join the comment they answer.
 */
import { strFromU8, unzipSync } from 'fflate'

/** A place in the file: a paragraph of a chapter (by its place in the chapter), and a character in it. */
export interface Spot {
  para: number
  offset: number
}

/** A chapter of the returned file: its bookmark (if kept), title and paragraphs' text. */
export interface ReturnedChapter {
  /** The bookmark's name (`iw_…`), if the file kept it. */
  bookmark: string | null
  title: string
  paragraphs: string[]
}

/** A reader's comment and the passage it's on. */
export interface ReturnedComment {
  id: string
  author: string
  /** When it was written (ISO), if the file says. */
  date: string
  text: string
  /** Marked done in Word. */
  done: boolean
  /** The chapter it's in (an index into `chapters`), or -1 for before the first chapter (the title page). */
  chapter: number
  start: Spot
  end: Spot
  /** The passage's words (empty for a comment on a point). */
  quote: string
}

/** A returned readers' copy, read. */
export interface ReturnedFile {
  chapters: ReturnedChapter[]
  comments: ReturnedComment[]
}

/** Children of an element whose text isn't the paragraph's as it was sent. */
const SKIP = new Set(['w:pPr', 'w:rPr', 'w:ins', 'w:moveTo', 'mc:Fallback', 'w:instrText', 'w:drawing', 'w:pict', 'w:txbxContent', 'w:footnoteReference', 'w:endnoteReference'])

const xmlOf = (files: Record<string, Uint8Array>, name: string) => (files[name] ? new DOMParser().parseFromString(strFromU8(files[name]), 'application/xml') : null)
const elements = (doc: Document | Element, tag: string) => [...doc.getElementsByTagName(tag)]

/** Whether an element is inside a text box. */
function inTextBox(el: Element): boolean {
  for (let up = el.parentElement; up; up = up.parentElement) if (up.tagName === 'w:txbxContent') return true
  return false
}

/** A paragraph's style id ("Heading1"), if it has one. */
const styleOf = (p: Element) => elements(p, 'w:pStyle')[0]?.getAttribute('w:val') ?? ''

/**
 * Read the comments of a returned readers' copy (.docx).
 * @throws When the file isn't a Word document.
 */
export function readReturnedDocx(bytes: Uint8Array, fileName: string): ReturnedFile {
  let files: Record<string, Uint8Array>
  try {
    files = unzipSync(bytes, { filter: (f) => /^word\/(document|comments|commentsExtended)\.xml$/.test(f.name) })
  } catch {
    throw new Error(`“${fileName}” isn’t a Word document Inkwell can read.`)
  }
  const doc = xmlOf(files, 'word/document.xml')
  if (!doc) throw new Error(`“${fileName}” isn’t a Word document Inkwell can read.`)

  const chapters: ReturnedChapter[] = []
  const starts = new Map<string, { chapter: number; spot: Spot }>()
  const ends = new Map<string, { chapter: number; spot: Spot }>()
  const points = new Map<string, { chapter: number; spot: Spot }>()
  // Text of the paragraphs so far, for the quotes: by chapter, then paragraph.
  const textAt = (chapter: number, para: number) => (chapter >= 0 ? chapters[chapter].paragraphs[para] : (front[para] ?? ''))
  const front: string[] = []

  for (const p of elements(doc, 'w:p')) {
    // A paragraph inside a text box isn't part of the text as it was sent.
    if (inTextBox(p)) continue
    let text = ''
    const here: { kind: 'start' | 'end' | 'point'; id: string; offset: number }[] = []
    const walk = (el: Element) => {
      for (const child of el.children) {
        const tag = child.tagName
        if (SKIP.has(tag)) continue
        if (tag === 'w:t' || tag === 'w:delText') text += child.textContent ?? ''
        else if (tag === 'w:tab') text += '\t'
        else if (tag === 'w:br' || tag === 'w:cr') text += '\n'
        else if (tag === 'w:noBreakHyphen') text += '‑'
        else if (tag === 'w:commentRangeStart') here.push({ kind: 'start', id: child.getAttribute('w:id') ?? '', offset: text.length })
        else if (tag === 'w:commentRangeEnd') here.push({ kind: 'end', id: child.getAttribute('w:id') ?? '', offset: text.length })
        else if (tag === 'w:commentReference') here.push({ kind: 'point', id: child.getAttribute('w:id') ?? '', offset: text.length })
        else walk(child)
      }
    }
    walk(p)

    const bookmark = elements(p, 'w:bookmarkStart')
      .map((b) => b.getAttribute('w:name') ?? '')
      .find((n) => n.startsWith('iw_'))
    if (bookmark || /^(?:Heading1|heading 1)$/i.test(styleOf(p))) chapters.push({ bookmark: bookmark ?? null, title: text.trim(), paragraphs: [] })

    const chapter = chapters.length - 1
    const list = chapter >= 0 ? chapters[chapter].paragraphs : front
    const para = list.length
    list.push(text)
    for (const mark of here) {
      const at = { chapter, spot: { para, offset: mark.offset } }
      if (mark.kind === 'start') starts.set(mark.id, at)
      else if (mark.kind === 'end') ends.set(mark.id, at)
      else if (!points.has(mark.id)) points.set(mark.id, at)
    }
  }

  // The comments themselves, and which answer which.
  const notes = xmlOf(files, 'word/comments.xml')
  const extended = xmlOf(files, 'word/commentsExtended.xml')
  const parentOfPara = new Map<string, string>()
  const doneByPara = new Map<string, boolean>()
  if (extended) {
    for (const ex of elements(extended, 'w15:commentEx')) {
      const id = ex.getAttribute('w15:paraId') ?? ''
      const parent = ex.getAttribute('w15:paraIdParent')
      if (parent) parentOfPara.set(id, parent)
      doneByPara.set(id, ex.getAttribute('w15:done') === '1')
    }
  }

  const comments: ReturnedComment[] = []
  const byLastPara = new Map<string, ReturnedComment>()
  for (const c of notes ? elements(notes, 'w:comment') : []) {
    const id = c.getAttribute('w:id') ?? ''
    const paras = elements(c, 'w:p')
    const body = paras
      .map((p) =>
        elements(p, 'w:t')
          .map((t) => t.textContent ?? '')
          .join(''),
      )
      .join('\n')
      .trim()
    const lastPara = paras.at(-1)?.getAttribute('w14:paraId') ?? ''
    const author = (c.getAttribute('w:author') ?? '').trim() || 'A reader'
    const parent = byLastPara.get(parentOfPara.get(lastPara) ?? '')
    if (parent) {
      // A reply: it joins the comment it answers.
      if (body) parent.text += `\n\n${author}: ${body}`
      byLastPara.set(lastPara, parent)
      continue
    }
    const start = starts.get(id) ?? points.get(id)
    const end = ends.get(id) ?? start
    if (!start || !end || !body) continue
    const sameChapter = end.chapter === start.chapter
    const quote = !sameChapter
      ? ''
      : start.spot.para === end.spot.para
        ? textAt(start.chapter, start.spot.para).slice(start.spot.offset, end.spot.offset)
        : [textAt(start.chapter, start.spot.para).slice(start.spot.offset), ...Array.from({ length: end.spot.para - start.spot.para - 1 }, (_, k) => textAt(start.chapter, start.spot.para + 1 + k)), textAt(end.chapter, end.spot.para).slice(0, end.spot.offset)].join('\n')
    const comment: ReturnedComment = {
      id,
      author,
      date: c.getAttribute('w:date') ?? '',
      text: body,
      done: doneByPara.get(lastPara) ?? false,
      chapter: start.chapter,
      start: start.spot,
      end: sameChapter ? end.spot : { para: start.spot.para, offset: textAt(start.chapter, start.spot.para).length },
      quote: quote.trim(),
    }
    comments.push(comment)
    if (lastPara) byLastPara.set(lastPara, comment)
  }
  return { chapters, comments }
}
