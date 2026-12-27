/**
 * Project-wide search and replace: every chapter's text plus the codex.
 *
 * Chapters are searched as ProseMirror documents with the editor's own
 * `findMatches`, so "match 3 in chapter 2" here is exactly match 3 when that
 * chapter's find bar opens. Parsed documents are cached per content object,
 * which changes on every edit, so the cache never goes stale.
 */
import { getSchema } from '@tiptap/core'
import type { Node as PMNode, Schema } from '@tiptap/pm/model'
import { Node } from '@tiptap/pm/model'
import { EditorState } from '@tiptap/pm/state'
import type { JSONContent } from '@tiptap/react'
import type { CodexEntry, Id, Project, Relationship } from '@/domain/types'
import { findMatches, findPattern, type FindOptions } from '@/features/editor/find/findExtension'
import { manuscriptSchema } from '@/features/editor/schema'
import { countWords } from '@/lib/text/words'

/** A short piece of text around a match, split so the match can be highlighted. */
export interface Snippet {
  before: string
  match: string
  after: string
}

/** One match in a chapter. `index` is its number in the chapter (document order). */
export interface ChapterHit extends Snippet {
  index: number
}

/** All matches in one chapter. */
export interface ChapterResult {
  chapterId: Id
  title: string
  hits: ChapterHit[]
}

/** One match in a codex entry: which part of it, and the text around the match. */
export interface CodexHit extends Snippet {
  /** "Name", "Also known as", "Summary", a custom field's name, or "With Voss" for a note on them both. */
  field: string
}

/** All matches in one codex entry. */
export interface CodexResult {
  entryId: Id
  name: string
  kind: CodexEntry['kind']
  hits: CodexHit[]
}

/** Everything found, chapters in binder order, then codex entries by name. */
export interface ProjectSearchResults {
  chapters: ChapterResult[]
  codex: CodexResult[]
  /** Total matches in chapters (the ones replace would change). */
  chapterMatches: number
  /** Total matches in the codex. */
  codexMatches: number
}

/** Characters of context on each side of a match in a snippet. */
const CONTEXT = 40
const LEAF = '￼'

let schema: Schema | null = null
const manuscript = () => (schema ??= getSchema(manuscriptSchema))

const docCache = new WeakMap<JSONContent, PMNode | null>()

/**
 * The chapter's content as a ProseMirror document, or null if it doesn't fit
 * the schema (it is then skipped rather than breaking the whole search).
 */
export function chapterDoc(content: JSONContent): PMNode | null {
  if (docCache.has(content)) return docCache.get(content)!
  let doc: PMNode | null = null
  try {
    doc = Node.fromJSON(manuscript(), content)
  } catch {
    doc = null
  }
  docCache.set(content, doc)
  return doc
}

/** Cut a snippet out of `text` around [start, end), trimmed to whole words. */
export function snippet(text: string, start: number, end: number): Snippet {
  let from = Math.max(0, start - CONTEXT)
  let to = Math.min(text.length, end + CONTEXT)
  // Don't start or end mid-word, unless the word is the whole context.
  if (from > 0) {
    const space = text.indexOf(' ', from)
    if (space !== -1 && space < start) from = space + 1
  }
  if (to < text.length) {
    const space = text.lastIndexOf(' ', to)
    if (space >= end) to = space
  }
  const clean = (s: string) => s.replaceAll(LEAF, ' ').replace(/\s+/g, ' ')
  return {
    before: (from > 0 ? '…' : '') + clean(text.slice(from, start)),
    match: clean(text.slice(start, end)),
    after: clean(text.slice(end, to)) + (to < text.length ? '…' : ''),
  }
}

function searchChapterDoc(doc: PMNode, options: FindOptions): ChapterHit[] {
  return findMatches(doc, options).map((m, index) => {
    const $from = doc.resolve(m.from)
    const block = $from.parent
    const text = block.textBetween(0, block.content.size, undefined, LEAF)
    const offset = m.from - $from.start()
    return { index, ...snippet(text, offset, offset + (m.to - m.from)) }
  })
}

function searchText(text: string, re: RegExp, field: string): CodexHit[] {
  const hits: CodexHit[] = []
  for (const m of text.matchAll(re)) {
    if (m[0].length) hits.push({ field, ...snippet(text, m.index, m.index + m[0].length) })
  }
  return hits
}

/** The entry a note on two linked cards is found under: the one the link was drawn from, or the other when that's a chapter or a canvas note. */
export function noteHome(codex: Project['codex'], rel: Pick<Relationship, 'from' | 'to'>): Id | null {
  return codex[rel.from] ? rel.from : codex[rel.to] ? rel.to : null
}

/** What the card at the other end of a link goes by. */
function otherName(project: Project, id: Id): string {
  return (project.codex[id]?.name ?? project.chapters[id]?.title)?.trim() || 'another card'
}

function searchEntry(project: Project, entry: CodexEntry, re: RegExp): CodexHit[] {
  return [
    ...searchText(entry.name, re, 'Name'),
    ...searchText(entry.aliases.join(', '), re, 'Also known as'),
    ...searchText(entry.summary, re, 'Summary'),
    ...Object.entries(entry.fields).flatMap(([key, value]) => searchText(value, re, key)),
    // What a detail changes to later in the story.
    ...(entry.changes ?? []).flatMap((c) => searchText(c.value, re, `${c.field} (later)`)),
    ...project.relationships.flatMap((r) => (r.note && noteHome(project.codex, r) === entry.id ? searchText(r.note, re, `With ${otherName(project, r.from === entry.id ? r.to : r.from)}`) : [])),
  ]
}

/**
 * Search the whole project.
 * @returns empty results for an empty query.
 */
export function searchProject(project: Project, options: FindOptions): ProjectSearchResults {
  const re = findPattern(options)
  const results: ProjectSearchResults = { chapters: [], codex: [], chapterMatches: 0, codexMatches: 0 }
  if (!re) return results

  for (const id of project.chapterOrder) {
    const chapter = project.chapters[id]
    const doc = chapter && chapterDoc(chapter.content)
    if (!doc) continue
    const hits = searchChapterDoc(doc, options)
    if (hits.length) {
      results.chapters.push({ chapterId: id, title: chapter.title, hits })
      results.chapterMatches += hits.length
    }
  }

  const entries = Object.values(project.codex).sort((a, b) => a.name.localeCompare(b.name))
  for (const entry of entries) {
    const hits = searchEntry(project, entry, re)
    if (hits.length) {
      results.codex.push({ entryId: entry.id, name: entry.name, kind: entry.kind, hits })
      results.codexMatches += hits.length
    }
  }
  return results
}

/** The result of replacing in one chapter's document. */
export interface ReplacedDoc {
  content: JSONContent
  wordCount: number
  replaced: number
}

/**
 * Replace every match in a chapter document, keeping each match's formatting
 * (same rules as the editor's Replace all).
 * @returns null if there was nothing to replace.
 */
export function replaceInDoc(doc: PMNode, options: FindOptions, replacement: string): ReplacedDoc | null {
  const matches = findMatches(doc, options)
  if (!matches.length) return null
  const tr = EditorState.create({ doc }).tr
  // Back to front so earlier positions stay valid.
  for (const m of [...matches].reverse()) tr.insertText(replacement, m.from, m.to)
  return {
    content: tr.doc.toJSON() as JSONContent,
    wordCount: countWords(tr.doc.textBetween(0, tr.doc.content.size, '\n\n', ' ')),
    replaced: matches.length,
  }
}
