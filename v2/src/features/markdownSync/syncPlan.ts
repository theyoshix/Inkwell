/**
 * The Markdown folder's bookkeeping, pure: which files to write, rename and
 * remove after a save, and which were changed in another editor (those are
 * never overwritten; the writer brings them in or keeps Inkwell's).
 *
 * A manifest kept in the folder (`.inkwell-sync.json`) lists the files Inkwell
 * wrote, the chapter each holds and a hash of what was written. A file that's
 * not in it is someone else's and is never touched; one whose text no longer
 * matches its hash was changed outside Inkwell.
 */
import type { Id, Project } from '@/domain/types'
import { chapterToMarkdown, markdownToChapter } from './markdown'

/** The manifest's file name, in the Markdown folder. */
export const MANIFEST = '.inkwell-sync.json'

/** What Inkwell wrote: file name to the chapter it holds and a hash of its text. */
export interface Manifest {
  version: 1
  files: Record<string, { chapter: Id; hash: string }>
}

/** A file changed in another editor since Inkwell wrote it. */
export interface ChangedFile {
  name: string
  chapterId: Id
  text: string
}

/** What to do to the folder, and the manifest afterwards. */
export interface SyncPlan {
  writes: { name: string; text: string }[]
  removes: string[]
  manifest: Manifest
  /** Files changed outside Inkwell, for chapters still in the book (left as they are). */
  changed: ChangedFile[]
}

/** An empty manifest. */
export const emptyManifest = (): Manifest => ({ version: 1, files: {} })

/** A manifest read from the folder, or an empty one if it's missing or unreadable. */
export function readManifest(text: string | null): Manifest {
  if (!text) return emptyManifest()
  try {
    const parsed = JSON.parse(text) as Partial<Manifest>
    return parsed.version === 1 && parsed.files && typeof parsed.files === 'object' ? { version: 1, files: parsed.files } : emptyManifest()
  } catch {
    return emptyManifest()
  }
}

/** Text as compared: line endings and trailing spaces don't count (editors change them freely). */
export const normalizeText = (text: string) =>
  text
    .replace(/^﻿/, '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.replace(/[ \t]+$/, ''))
    .join('\n')
    .trimEnd()

/** A short hash of a text (cyrb53), after normalizing it. */
export function hashText(text: string): string {
  const s = normalizeText(text)
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)
}

/** A file name for a chapter: its place and title ("03 The Glass Marsh.md"), safe on every system. */
export function fileNameFor(index: number, title: string, count: number): string {
  const digits = Math.max(2, String(count).length)
  const safe = [...title]
    .filter((ch) => ch.charCodeAt(0) >= 32)
    .join('')
    .replace(/[<>:"/\\|?*]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/, '')
    .slice(0, 80)
  return `${String(index + 1).padStart(digits, '0')}${safe ? ` ${safe}` : ''}.md`
}

/** A chapter's file, as Inkwell would write it now. */
export function markdownOf(project: Pick<Project, 'chapters'>, chapterId: Id): string {
  const c = project.chapters[chapterId]
  return chapterToMarkdown({ id: c.id, title: c.title, status: c.status, synopsis: c.synopsis, content: c.content })
}

/**
 * Whether a file says the same as Inkwell's version of the chapter, once read
 * (so a change of spacing or line endings, or a re-save in another editor,
 * isn't a change).
 */
export function sameAsChapter(text: string, project: Pick<Project, 'chapters'>, chapterId: Id): boolean {
  const chapter = project.chapters[chapterId]
  const read = markdownToChapter(text, chapter.content)
  const back = chapterToMarkdown({
    id: chapterId,
    title: read.title ?? chapter.title,
    status: read.status ?? chapter.status,
    synopsis: read.synopsis ?? chapter.synopsis,
    content: read.content,
  })
  return normalizeText(back) === normalizeText(markdownOf(project, chapterId))
}

/**
 * Plan a sync. `present` is every .md file in the folder by name, with its
 * text (null when it couldn't be read). Chapters in `overwrite` are written
 * even if their file was changed outside (the writer chose Inkwell's).
 */
export function planSync(project: Pick<Project, 'chapters' | 'chapterOrder'>, manifest: Manifest, present: Map<string, string | null>, overwrite: ReadonlySet<Id> = new Set()): SyncPlan {
  const writes: SyncPlan['writes'] = []
  const removes: string[] = []
  const files: Manifest['files'] = {}
  const changed: ChangedFile[] = []
  const lower = (n: string) => n.toLowerCase()

  // Inkwell's files as they stand: changed outside, or not.
  const held = new Set<Id>()
  const unchanged = new Map<Id, string>()
  const stale: string[] = []
  const theirs: string[] = []
  for (const [name, entry] of Object.entries(manifest.files)) {
    const text = present.get(name)
    const inBook = !!project.chapters[entry.chapter]
    if (text === undefined || text === null) continue // gone (or unreadable): written again below
    const edited = hashText(text) !== entry.hash
    if (inBook && edited && !overwrite.has(entry.chapter) && !sameAsChapter(text, project, entry.chapter)) {
      held.add(entry.chapter)
      files[name] = entry
      changed.push({ name, chapterId: entry.chapter, text })
    } else if (!inBook && edited) {
      // The chapter's gone but the file has someone's edits: it's theirs now.
      theirs.push(name)
    } else if (inBook && !unchanged.has(entry.chapter)) unchanged.set(entry.chapter, name)
    else stale.push(name)
  }

  // Names in use by files Inkwell doesn't own, or holds back.
  const taken = new Set([...present.keys()].filter((n) => !manifest.files[n]).map(lower))
  for (const name of [...Object.keys(files), ...theirs]) taken.add(lower(name))

  const ids = project.chapterOrder.filter((id) => project.chapters[id])
  ids.forEach((id, i) => {
    if (held.has(id)) return
    let name = fileNameFor(i, project.chapters[id].title, ids.length)
    for (let n = 2; taken.has(lower(name)); n++) name = name.replace(/(?: \(\d+\))?\.md$/, ` (${n}).md`)
    taken.add(lower(name))
    const text = markdownOf(project, id)
    const hash = hashText(text)
    files[name] = { chapter: id, hash }
    const old = unchanged.get(id)
    if (old && lower(old) !== lower(name)) removes.push(old)
    const there = present.get(name)
    if (there == null || hashText(there) !== hash) writes.push({ name, text })
  })

  // Files of chapters no longer in the book (unchanged since written), and doubles.
  for (const [name, entry] of Object.entries(manifest.files)) {
    if (!project.chapters[entry.chapter] && present.get(name) != null && hashText(present.get(name)!) === entry.hash) removes.push(name)
  }
  for (const name of stale) if (!files[name]) removes.push(name)

  return { writes, removes: [...new Set(removes)].filter((n) => !files[n]), manifest: { version: 1, files }, changed }
}
