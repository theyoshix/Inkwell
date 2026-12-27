/**
 * Reading a copy that came back from a beta reader or an editor: the comments
 * and tracked changes in it, who made them, and exactly where (the chapter,
 * the paragraph as it was sent, the characters). Pure: bytes in, comments and
 * changes out.
 *
 * Chapters are found by the bookmark the readers' copy put on each title
 * (`iw_<chapter id>`), else by their Heading 1 titles (Google Docs drops
 * bookmarks). Text put in with tracked changes is left out of the paragraphs
 * and text taken out is kept, so they read as they were sent; a paragraph
 * split in two is still one. Replies join the comment they answer.
 */
import { strFromU8, unzipSync } from 'fflate'
import type { EditorEditRun } from '@/domain/types'
import { changesIn, type ChangeBy, type Piece, type ReturnedEdit } from './trackedChanges'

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

/** A returned copy, read. */
export interface ReturnedFile {
  chapters: ReturnedChapter[]
  comments: ReturnedComment[]
  /** The tracked changes, in reading order. */
  edits: ReturnedEdit[]
  /** Tracked changes there are but that aren't read: to formatting, and to footnotes. */
  leftOut: { formatting: boolean; footnotes: boolean }
}

/** Children of an element whose text isn't the paragraph's. */
const SKIP = new Set(['w:pPr', 'w:rPr', 'mc:Fallback', 'w:instrText', 'w:drawing', 'w:pict', 'w:txbxContent', 'w:footnoteReference', 'w:endnoteReference'])

const xmlOf = (files: Record<string, Uint8Array>, name: string) => (files[name] ? new DOMParser().parseFromString(strFromU8(files[name]), 'application/xml') : null)
const elements = (doc: Document | Element, tag: string) => [...doc.getElementsByTagName(tag)]

/** Whether an element is inside a text box. */
function inTextBox(el: Element): boolean {
  for (let up = el.parentElement; up; up = up.parentElement) if (up.tagName === 'w:txbxContent') return true
  return false
}

/** A paragraph's style id ("Heading1"), if it has one. */
const styleOf = (p: Element) => elements(p, 'w:pStyle')[0]?.getAttribute('w:val') ?? ''

const child = (el: Element | undefined, tag: string) => (el ? [...el.children].find((c) => c.tagName === tag) : undefined)

/** Who made a tracked change. */
const changeBy = (el: Element): ChangeBy => ({ author: (el.getAttribute('w:author') ?? '').trim() || 'Your editor', date: el.getAttribute('w:date') ?? '' })

/** How a run of text looks. */
function lookOf(run: Element): Omit<EditorEditRun, 'text'> {
  const props = child(run, 'w:rPr')
  const on = (tag: string) => {
    const el = child(props, tag)
    return !!el && !/^(?:0|false|none)$/.test(el.getAttribute('w:val') ?? '')
  }
  return { ...(on('w:b') && { bold: true }), ...(on('w:i') && { italic: true }), ...(on('w:u') && { underline: true }), ...((on('w:strike') || on('w:dstrike')) && { strike: true }) }
}

/** Whether a paragraph's end was itself put in or taken out. */
function endOf(p: Element): { kind: Piece['kind']; by?: ChangeBy } {
  const mark = child(child(p, 'w:pPr'), 'w:rPr')
  const put = child(mark, 'w:ins') ?? child(mark, 'w:moveTo')
  const taken = child(mark, 'w:del') ?? child(mark, 'w:moveFrom')
  // Put in by one person and taken out by another: it never was.
  return put ? { kind: 'ins', by: changeBy(put) } : taken ? { kind: 'del', by: changeBy(taken) } : { kind: 'same' }
}

/**
 * Read the comments and tracked changes of a returned copy (.docx).
 * @throws When the file isn't a Word document.
 */
export function readReturnedDocx(bytes: Uint8Array, fileName: string): ReturnedFile {
  let files: Record<string, Uint8Array>
  try {
    files = unzipSync(bytes, { filter: (f) => /^word\/(document|comments|commentsExtended|footnotes)\.xml$/.test(f.name) })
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
  /** Every piece of each chapter's text, changes and all; the front matter's under -1. */
  const pieces = new Map<number, Piece[]>()
  /** The last paragraph's end was put in, so what follows is still the same paragraph as it was sent. */
  let goesOn = false

  for (const p of elements(doc, 'w:p')) {
    // A paragraph inside a text box isn't part of the text as it was sent.
    if (inTextBox(p)) continue
    let text = ''
    const here: { kind: 'start' | 'end' | 'point'; id: string; offset: number }[] = []
    const parts: Piece[] = []
    const add = (words: string, run: Element, change: Pick<Piece, 'kind' | 'by'>) => {
      if (!words) return
      if (change.kind !== 'ins') text += words
      parts.push({ ...change, run: { ...lookOf(run), text: words } })
    }
    const walk = (el: Element, change: Pick<Piece, 'kind' | 'by'>) => {
      for (const child of el.children) {
        const tag = child.tagName
        if (SKIP.has(tag)) continue
        if (tag === 'w:t' || tag === 'w:delText') add(child.textContent ?? '', el, change)
        else if (tag === 'w:tab') add('\t', el, change)
        else if (tag === 'w:br' || tag === 'w:cr') add('\n', el, change)
        else if (tag === 'w:noBreakHyphen') add('‑', el, change)
        else if (tag === 'w:commentRangeStart') here.push({ kind: 'start', id: child.getAttribute('w:id') ?? '', offset: text.length })
        else if (tag === 'w:commentRangeEnd') here.push({ kind: 'end', id: child.getAttribute('w:id') ?? '', offset: text.length })
        else if (tag === 'w:commentReference') here.push({ kind: 'point', id: child.getAttribute('w:id') ?? '', offset: text.length })
        else if (tag === 'w:ins' || tag === 'w:moveTo') walk(child, { kind: 'ins', by: changeBy(child) })
        else if (tag === 'w:del' || tag === 'w:moveFrom') {
          // Put in and then taken out again: it was never in the copy that was sent.
          if (change.kind !== 'ins') walk(child, { kind: 'del', by: changeBy(child) })
        } else walk(child, change)
      }
    }
    walk(p, { kind: 'same' })
    const end = endOf(p)

    const bookmark = elements(p, 'w:bookmarkStart')
      .map((b) => b.getAttribute('w:name') ?? '')
      .find((n) => n.startsWith('iw_'))
    const isNew = !text && parts.some((x) => x.kind === 'ins')
    const opens = bookmark || (/^(?:Heading1|heading 1)$/i.test(styleOf(p)) && !isNew)
    if (opens) goesOn = false
    if (opens) chapters.push({ bookmark: bookmark ?? null, title: text.trim(), paragraphs: [] })

    const chapter = chapters.length - 1
    const list = chapter >= 0 ? chapters[chapter].paragraphs : front
    const stream = pieces.get(chapter) ?? []
    pieces.set(chapter, stream)
    // A new paragraph whose end isn't marked as new (some programs don't): then it's the end before it that is.
    if (!goesOn && isNew && end.kind === 'same' && list.length && !opens) {
      stream[stream.length - 1] = { kind: 'ins', brk: true, run: { text: '' }, by: parts.find((x) => x.by)!.by }
      goesOn = true
    }
    if (!goesOn) list.push('')
    const para = list.length - 1
    const before = list[para].length
    list[para] += text
    stream.push(...parts, { ...end, brk: true, run: { text: '' } })
    goesOn = end.kind === 'ins'
    for (const mark of here) {
      const at = { chapter, spot: { para, offset: before + mark.offset } }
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

  // New paragraphs at the end of a chapter: they come after its last one, not in a paragraph of their own that was never sent.
  for (const [chapter, stream] of pieces) {
    const list = chapter < 0 ? front : chapters[chapter].paragraphs
    const before = stream.findLastIndex((x) => x.brk && x.kind !== 'ins')
    const end = stream.at(-1)!
    if (list.length < 2 || list.at(-1) !== '' || end.kind !== 'ins' || stream[before]?.kind !== 'same') continue
    stream[stream.length - 1] = stream[before]
    stream[before] = end
    list.pop()
    for (const at of [...starts.values(), ...ends.values(), ...points.values()]) if (at.chapter === chapter && at.spot.para >= list.length) at.spot = { para: list.length - 1, offset: list.at(-1)!.length }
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
  const footnotes = files['word/footnotes.xml'] ? strFromU8(files['word/footnotes.xml']) : ''
  return {
    chapters,
    comments,
    edits: [...pieces].flatMap(([chapter, stream]) => (stream.some((x) => x.kind !== 'same') ? changesIn(stream, chapter, chapter < 0 ? front : chapters[chapter].paragraphs) : [])),
    leftOut: { formatting: elements(doc, 'w:rPrChange').length > 0 || elements(doc, 'w:pPrChange').length > 0, footnotes: /<w:(?:ins|del) /.test(footnotes) },
  }
}
