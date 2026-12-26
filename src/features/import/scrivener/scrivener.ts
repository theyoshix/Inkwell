/**
 * Reading a Scrivener project: the binder (the .scrivx file) and the files
 * beside it, into chapters with their synopses, status, keywords and notes,
 * plus the character and place sketches, the research and loose notes.
 * Pure but for the reader it's given, so it reads a project folder on the
 * desktop and a backup .zip alike, and is tested without either.
 *
 * Both layouts Scrivener has used are read: Scrivener 3 keeps each item in
 * `Files/Data/<UUID>/` (content.rtf, synopsis.txt, notes.rtf), Scrivener 2 in
 * `Files/Docs/<ID>.rtf`, `<ID>_synopsis.txt` and `<ID>_notes.rtf`.
 *
 * The Draft (Manuscript) folder becomes chapters:
 * - a document on its own is a chapter;
 * - a folder of documents is a chapter, its documents the scenes (joined by
 *   scene breaks, each scene's synopsis, or else its title, its summary);
 * - a folder of folders is a part: what's inside is read the same way.
 */
import type { JSONContent } from '@tiptap/react'
import { strFromU8, unzipSync } from 'fflate'
import { newId, type ChapterStatus, type CodexKind } from '@/domain/types'
import { bytesToDataUrl } from '@/lib/images/images'
import { countWords } from '@/lib/text/words'
import { paragraph, SCENE_BREAK_LINE, type ImportedChapter, type ImportedManuscript, type Run } from '../parseManuscript'
import { decodeRtf, rtfParagraphs } from './rtf'

/** Reads a file of the project by its path inside the project folder ("Files/Data/…"); null when there's none. */
export type ScrivenerReader = (path: string) => Promise<Uint8Array | null>

/** A sketch from a Characters, Places (and so on) folder, for the codex. */
export interface ImportedSketch {
  kind: CodexKind
  name: string
  summary: string
  /** "Label: value" lines of the sketch. */
  fields: Record<string, string>
}

/** A research document: its words become a quote, a picture an image on the shelf. */
export interface ImportedResearch {
  kind: 'quote' | 'image'
  /** The document's title (a quote's source, an image's caption). */
  title: string
  /** A quote's words. */
  text: string
  /** An image, as a data URL (shrunk when it's brought in). */
  image?: string
}

/** A keyword used in the draft, and on how many chapters and scenes. */
export interface ImportedKeyword {
  name: string
  count: number
}

/** What a Scrivener project holds besides the manuscript. */
export interface ScrivenerExtras {
  keywords: ImportedKeyword[]
  sketches: ImportedSketch[]
  research: ImportedResearch[]
  /** Documents from a Notes or Ideas folder, as canvas notes. */
  notes: string[]
  /** What isn't brought in (other folders, PDFs, web pages), by title. */
  leftOut: string[]
}

/** A Scrivener project, read. */
export interface ScrivenerImport {
  manuscript: ImportedManuscript
  extras: ScrivenerExtras
}

/** A binder item as the .scrivx lists it. */
interface Item {
  id: string
  type: string
  title: string
  keywords: string[]
  status?: ChapterStatus
  /** A synopsis kept in the .scrivx itself (some older projects). */
  synopsis?: string
  children: Item[]
}

/** A document with what's in its files. */
interface Doc {
  item: Item
  paragraphs: Run[][]
  synopsis: string
  notes: string
}

/** The direct children of an element with a tag name. */
const childrenOf = (el: Element, tag: string) => [...el.children].filter((c) => c.tagName === tag)
const childOf = (el: Element, tag: string) => childrenOf(el, tag)[0] as Element | undefined
const textOf = (el: Element | undefined) => el?.textContent?.trim() ?? ''

/** A status's name as Inkwell's: done, revising or draft (none for "No Status"). */
export function statusFromName(name: string): ChapterStatus | undefined {
  const s = name.toLowerCase()
  if (!s || /no status/.test(s)) return undefined
  if (/done|final|complete|finished/.test(s)) return 'done'
  if (/revis|edit|second|2nd/.test(s)) return 'revising'
  return 'draft'
}

/** The binder of a .scrivx file, its top-level items. */
function readBinder(xml: string, fileName: string): Item[] {
  const doc = new DOMParser().parseFromString(xml.replace(/^﻿/, ''), 'application/xml')
  const root = doc.documentElement
  const binder = root && !doc.getElementsByTagName('parsererror').length ? childOf(root, 'Binder') : undefined
  if (!binder) throw new Error(`“${fileName}” isn't a Scrivener project Inkwell can read.`)

  // The project's keywords and statuses, by id.
  const keywordNames = new Map<string, string>()
  for (const list of childrenOf(root, 'Keywords')) {
    for (const k of childrenOf(list, 'Keyword')) {
      const id = k.getAttribute('ID')
      const name = textOf(childOf(k, 'Title')) || textOf(k)
      if (id !== null && name) keywordNames.set(id, name)
    }
  }
  const statusNames = new Map<string, string>()
  for (const s of doc.getElementsByTagName('Status')) {
    const id = s.getAttribute('ID')
    if (id !== null) statusNames.set(id, textOf(s))
  }

  const keywordsOf = (el: Element): string[] => {
    // Kept on the item, or in its metadata.
    const meta = childOf(el, 'MetaData')
    const lists = [...childrenOf(el, 'Keywords'), ...(meta ? childrenOf(meta, 'Keywords') : [])]
    const names: string[] = []
    for (const list of lists) {
      if (!list.children.length) {
        names.push(...textOf(list).split(/[,;\n]/))
        continue
      }
      for (const k of list.children) {
        const id = k.getAttribute('ID') ?? (k.tagName === 'KeywordID' ? textOf(k) : null)
        names.push((id !== null && keywordNames.get(id)) || (k.tagName === 'KeywordID' ? '' : textOf(childOf(k, 'Title')) || textOf(k)))
      }
    }
    return [...new Set(names.map((n) => n.trim()).filter(Boolean))]
  }

  const itemOf = (el: Element): Item => {
    const meta = childOf(el, 'MetaData')
    const statusId = textOf(meta && childOf(meta, 'StatusID'))
    const status = statusId ? statusFromName(statusNames.get(statusId) ?? '') : undefined
    const synopsis = textOf(childOf(el, 'Synopsis'))
    const kids = childOf(el, 'Children')
    return {
      id: el.getAttribute('UUID') ?? el.getAttribute('ID') ?? '',
      type: el.getAttribute('Type') ?? 'Text',
      title: textOf(childOf(el, 'Title')),
      keywords: keywordsOf(el),
      ...(status && { status }),
      ...(synopsis && { synopsis }),
      children: kids ? childrenOf(kids, 'BinderItem').map(itemOf) : [],
    }
  }
  return childrenOf(binder, 'BinderItem').map(itemOf)
}

/** The first of several files that's there. */
async function firstOf(read: ScrivenerReader, paths: string[]): Promise<Uint8Array | null> {
  for (const path of paths) {
    const bytes = await read(path)
    if (bytes) return bytes
  }
  return null
}

const IMAGE_TYPES: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' }

/** Reads the files of binder items, in either layout. */
function filesOf(read: ScrivenerReader) {
  const utf8 = (bytes: Uint8Array | null) => (bytes ? new TextDecoder('utf-8').decode(bytes).replace(/^﻿/, '').trim() : '')
  const rtf = (bytes: Uint8Array | null) => (bytes ? rtfParagraphs(decodeRtf(bytes)) : [])
  return {
    async doc(item: Item): Promise<Doc> {
      const { id } = item
      const [text, synopsis, notes] = await Promise.all([
        firstOf(read, [`Files/Data/${id}/content.rtf`, `Files/Docs/${id}.rtf`]),
        firstOf(read, [`Files/Data/${id}/synopsis.txt`, `Files/Docs/${id}_synopsis.txt`]),
        firstOf(read, [`Files/Data/${id}/notes.rtf`, `Files/Docs/${id}_notes.rtf`]),
      ])
      return {
        item,
        paragraphs: rtf(text),
        synopsis: utf8(synopsis) || item.synopsis || '',
        notes: rtf(notes)
          .map((p) => p.map((r) => r.text).join(''))
          .join('\n'),
      }
    },
    async image(item: Item): Promise<string | null> {
      for (const [ext, mime] of Object.entries(IMAGE_TYPES)) {
        const bytes = await firstOf(read, [`Files/Data/${item.id}/content.${ext}`, `Files/Docs/${item.id}.${ext}`])
        if (bytes) return bytesToDataUrl(bytes, mime)
      }
      return null
    },
  }
}

const isFolder = (item: Item) => /Folder$/.test(item.type) || item.children.length > 0
const plainOf = (p: Run[]) => p.map((r) => r.text).join('')
const hasWords = (doc: Doc) => doc.paragraphs.length > 0
/** Titles that say nothing about a scene ("Untitled", "Scene 4"). */
const BLAND_TITLE = /^(?:untitled(?: document)?|new (?:text|document)|scene\s*\d*|\d+)$/i

/** A paragraph of only `#` or `*`: how Scrivener writers often mark a scene break in the text. */
const LONE_MARK = /^\s*[#*]\s*$/

/** A document's paragraphs as content: scene-break lines become breaks, and none at either end. */
function blocksOf(doc: Doc): JSONContent[] {
  const isBreak = (p: Run[]) => SCENE_BREAK_LINE.test(plainOf(p)) || LONE_MARK.test(plainOf(p))
  const blocks = doc.paragraphs.map((p): JSONContent => (isBreak(p) ? { type: 'horizontalRule', attrs: { id: newId('sc') } } : paragraph(p)))
  while (blocks[0]?.type === 'horizontalRule') blocks.shift()
  while (blocks.at(-1)?.type === 'horizontalRule') blocks.pop()
  return blocks
}

/**
 * A chapter from its head (the folder or lone document it's named after) and
 * its scenes. With `scenes`, each document starts a scene after a break, its
 * synopsis (or a telling title) the scene's summary and its keywords the
 * scene's; the head's own are the chapter's.
 */
function chapterOf(head: Doc, docs: Doc[], scenes: boolean): ImportedChapter {
  const content: JSONContent[] = []
  const sceneSummaries: Record<string, string> = {}
  const sceneKeywords: Record<string, string[]> = {}
  for (const doc of docs) {
    let key = 'opening'
    if (content.length) {
      key = newId('sc')
      content.push({ type: 'horizontalRule', attrs: { id: key } })
    }
    const blocks = blocksOf(doc)
    content.push(...(blocks.length ? blocks : [{ type: 'paragraph' }]))
    if (!scenes || doc === head) continue
    const summary = doc.synopsis || (BLAND_TITLE.test(doc.item.title) ? '' : doc.item.title)
    if (summary) sceneSummaries[key] = summary
    if (doc.item.keywords.length) sceneKeywords[key] = doc.item.keywords
  }
  const notes = [head, ...docs.filter((d) => d !== head)].filter((d) => d.notes).map((d) => (d.item.title ? `${d.item.title}\n${d.notes}` : d.notes))
  const status = head.item.status ?? leastDone(docs.map((d) => d.item.status))
  const text = docs.flatMap((d) => d.paragraphs.map(plainOf)).join('\n')
  return {
    title: head.item.title || 'Untitled chapter',
    content: { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] },
    wordCount: countWords(text),
    synopsis: head.synopsis,
    ...(status && { status }),
    ...(head.item.keywords.length && { keywords: head.item.keywords }),
    ...(Object.keys(sceneSummaries).length && { sceneSummaries }),
    ...(Object.keys(sceneKeywords).length && { sceneKeywords }),
    ...(notes.length && { notes }),
  }
}

/** The status furthest from done among some, if any are set. */
function leastDone(statuses: (ChapterStatus | undefined)[]): ChapterStatus | undefined {
  const order: ChapterStatus[] = ['draft', 'revising', 'done']
  const set = statuses.filter((s): s is ChapterStatus => !!s)
  return set.length ? order[Math.min(...set.map((s) => order.indexOf(s)))] : undefined
}

/** The kind of sketch a folder holds, from its name ("Characters", "Places"); null when it isn't one. */
export function sketchKindOf(folder: string): CodexKind | null {
  const name = folder.toLowerCase()
  if (/charact|\bcast\b|people|persons/.test(name)) return 'character'
  if (/place|location|setting/.test(name)) return 'location'
  if (/\bitems?\b|object|artifact|artefact/.test(name)) return 'item'
  if (/faction|organi[sz]ation|groups?\b|guild/.test(name)) return 'faction'
  if (/\blore\b|world|history|magic/.test(name)) return 'lore'
  return null
}

/**
 * A sketch from a document: "Label: value" lines are its details (a label
 * alone on its line takes the lines after it), the rest its summary, after
 * the synopsis.
 */
export function sketchOf(kind: CodexKind, name: string, lines: string[], synopsis = ''): ImportedSketch {
  const fields: Record<string, string> = {}
  const rest: string[] = []
  let open: string | null = null
  for (const line of lines) {
    const m = /^([^:]{1,40}):\s*(.*)$/.exec(line)
    if (m && m[1].trim().split(/\s+/).length <= 5) {
      const label = m[1].trim()
      fields[label] = m[2].trim()
      open = m[2].trim() ? null : label
    } else if (open) fields[open] = fields[open] ? `${fields[open]}\n${line}` : line
    else rest.push(line)
  }
  return {
    kind,
    name,
    summary: [synopsis, ...rest].filter(Boolean).join('\n\n'),
    fields: Object.fromEntries(Object.entries(fields).filter(([, v]) => v)),
  }
}

/** Keywords on chapters and scenes, in order of first use, with how often each is used. */
function keywordsIn(chapters: ImportedChapter[]): ImportedKeyword[] {
  const counts = new Map<string, number>()
  for (const c of chapters) {
    for (const k of [...(c.keywords ?? []), ...Object.values(c.sceneKeywords ?? {}).flat()]) counts.set(k, (counts.get(k) ?? 0) + 1)
  }
  return [...counts].map(([name, count]) => ({ name, count }))
}

/**
 * Read a Scrivener project from its .scrivx text and a reader for the files
 * beside it.
 * @throws When the .scrivx isn't a Scrivener project, or has no Draft folder.
 */
export async function parseScrivener(scrivx: string, read: ScrivenerReader, fileName: string): Promise<ScrivenerImport> {
  const binder = readBinder(scrivx, fileName)
  const files = filesOf(read)
  const extras: ScrivenerExtras = { keywords: [], sketches: [], research: [], notes: [], leftOut: [] }

  const draftChapters = async (items: Item[]): Promise<ImportedChapter[]> => {
    const out: ImportedChapter[] = []
    for (const item of items) {
      if (item.type === 'TrashFolder') continue
      const own = await files.doc(item)
      if (!isFolder(item)) {
        if (hasWords(own) || own.synopsis) out.push(chapterOf(own, [own], false))
      } else if (item.children.some(isFolder)) {
        // A part: its own words (if any) are a chapter, then what's in it. (In a folder of parts, the parts.)
        const inside = [...(hasWords(own) ? [chapterOf(own, [own], false)] : []), ...(await draftChapters(item.children))]
        out.push(...inside.map((c) => ({ ...c, part: c.part ?? item.title })))
      } else {
        const docs = [own, ...(await Promise.all(item.children.map((c) => files.doc(c))))].filter((d) => hasWords(d) || (d !== own && d.synopsis))
        if (docs.length || own.synopsis) out.push(chapterOf(own, docs, true))
      }
    }
    return out
  }

  /** Every document in some items (folders' own words too), for sketches and notes. */
  const docsIn = async (items: Item[]): Promise<Doc[]> => {
    const out: Doc[] = []
    for (const item of items) {
      if (item.type === 'Text' || isFolder(item)) out.push(await files.doc(item))
      out.push(...(await docsIn(item.children)))
    }
    return out
  }
  const sketchesFrom = async (kind: CodexKind, items: Item[]) => {
    for (const doc of await docsIn(items)) {
      if (doc.item.title && (hasWords(doc) || doc.synopsis)) extras.sketches.push(sketchOf(kind, doc.item.title, doc.paragraphs.map(plainOf), doc.synopsis))
    }
  }
  const researchFrom = async (items: Item[]) => {
    for (const item of items) {
      const kind = isFolder(item) ? sketchKindOf(item.title) : null
      if (kind) {
        await sketchesFrom(kind, item.children)
        continue
      }
      if (item.type === 'Image') {
        const image = await files.image(item)
        if (image) extras.research.push({ kind: 'image', title: item.title, text: '', image })
        else extras.leftOut.push(item.title)
      } else if (item.type === 'Text' || isFolder(item)) {
        const doc = await files.doc(item)
        const text = doc.paragraphs.map(plainOf).join('\n\n')
        if (text) extras.research.push({ kind: 'quote', title: item.title, text })
        await researchFrom(item.children)
      } else extras.leftOut.push(item.title)
    }
  }

  let chapters: ImportedChapter[] | null = null
  for (const item of binder) {
    if (item.type === 'DraftFolder') chapters = await draftChapters(item.children)
    else if (item.type === 'ResearchFolder') await researchFrom(item.children)
    else if (item.type === 'TrashFolder') continue
    else if (isFolder(item) && sketchKindOf(item.title)) await sketchesFrom(sketchKindOf(item.title)!, item.children)
    else if (isFolder(item) && /^(?:notes|ideas)$/i.test(item.title.trim())) {
      for (const doc of await docsIn(item.children)) {
        const text = doc.paragraphs.map(plainOf).join('\n')
        if (text) extras.notes.push(doc.item.title ? `${doc.item.title}\n${text}` : text)
      }
    } else if (item.title) extras.leftOut.push(item.title)
  }
  if (!chapters) throw new Error(`“${fileName}” has no Draft folder to import.`)
  extras.keywords = keywordsIn(chapters)
  return {
    // Said after "split by" when there are several chapters, alone when there's one.
    manuscript: { chapters, splitBy: chapters.length === 1 ? 'one chapter in the binder' : 'the binder', wordCount: chapters.reduce((sum, c) => sum + c.wordCount, 0) },
    extras,
  }
}

/** File types a project's zip is read for (the rest, such as PDFs, aren't brought in). */
const ZIPPED = /\.(?:scrivx|rtf|txt|png|jpe?g|gif|webp)$/i

/**
 * A Scrivener project inside a .zip (a Scrivener backup, or a zipped .scriv
 * folder): its .scrivx (the one nearest the top) and a reader for the files
 * beside it.
 * @throws When the file isn't a zip, or has no .scrivx in it.
 */
export function zippedProject(bytes: Uint8Array, fileName: string): { scrivxName: string; scrivx: string; read: ScrivenerReader } {
  let files: Record<string, Uint8Array>
  try {
    const raw = unzipSync(bytes, { filter: (f) => !f.name.startsWith('__MACOSX/') && ZIPPED.test(f.name) })
    files = Object.fromEntries(Object.entries(raw).map(([name, data]) => [name.replace(/\\/g, '/'), data]))
  } catch {
    throw new Error(`“${fileName}” isn't a zip file Inkwell can open.`)
  }
  const name = Object.keys(files)
    .filter((n) => /\.scrivx$/i.test(n))
    .sort((a, b) => a.split('/').length - b.split('/').length)[0]
  if (!name) throw new Error(`There's no Scrivener project (.scrivx) in “${fileName}”.`)
  const root = name.slice(0, name.lastIndexOf('/') + 1)
  return { scrivxName: name.slice(root.length), scrivx: strFromU8(files[name]), read: async (path) => files[root + path] ?? null }
}
