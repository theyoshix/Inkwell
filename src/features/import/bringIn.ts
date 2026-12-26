/**
 * Bringing an import into a project, in one pure step: chapters (with their
 * synopses, status, scene summaries and notes), codex entries, plot threads,
 * links, research and canvas notes. The same step makes a new project (from a
 * blank one) or adds to the open one (as one undo step).
 */
import { newResearchItem } from '@/domain/research'
import { newId, type Chapter, type CodexEntry, type CodexKind, type Id, type Part, type Project, type Relationship } from '@/domain/types'
import { addThread, threadList } from '@/features/threads/threads'
import { newPart } from '@/features/parts/parts'
import type { ImportedChapter } from './parseManuscript'

/** What a keyword becomes: a plot thread, a codex entry of a kind (linked to its chapters), or nothing. */
export type KeywordRole = 'thread' | 'skip' | CodexKind

/** A keyword and what the writer chose it becomes. */
export interface KeywordChoice {
  name: string
  /** Chapters and scenes it's on. */
  count: number
  role: KeywordRole
}

/** An entry to add to the codex (a name found, or a sketch). */
export interface EntryDraft {
  kind: CodexKind
  name: string
  aliases?: string[]
  summary?: string
  fields?: Record<string, string>
}

/** Everything settled in the import dialog, ready to bring in. */
export interface ImportPlan {
  chapters: ImportedChapter[]
  entries: EntryDraft[]
  keywords?: KeywordChoice[]
  /** For the research shelf; an image's `image` is an id in `images`. */
  research?: { kind: 'quote' | 'image'; title: string; text: string; image?: Id }[]
  images?: Record<Id, string>
  /** Loose canvas notes. */
  notes?: string[]
}

const key = (name: string) => name.trim().toLowerCase()

/**
 * The project with the import added after what's there. An entry, thread or
 * link the project already has (by name) is used rather than made twice.
 * @returns the project, and the first chapter added (to open).
 */
export function bringIn(project: Project, plan: ImportPlan): { project: Project; firstChapter: Id | null } {
  let next: Project = { ...project, codex: { ...project.codex }, relationships: [...project.relationships], notes: { ...project.notes } }

  // Entries by every name they go by.
  const entries = new Map<string, CodexEntry>()
  for (const e of Object.values(next.codex)) for (const n of [e.name, ...e.aliases]) if (!entries.has(key(n))) entries.set(key(n), e)
  const entryFor = (draft: EntryDraft): CodexEntry => {
    const known = entries.get(key(draft.name))
    if (known) return known
    const entry: CodexEntry = { id: newId('cx'), kind: draft.kind, name: draft.name.trim(), aliases: draft.aliases ?? [], summary: draft.summary ?? '', fields: draft.fields ?? {} }
    next.codex[entry.id] = entry
    for (const n of [entry.name, ...entry.aliases]) if (!entries.has(key(n))) entries.set(key(n), entry)
    return entry
  }
  for (const draft of plan.entries) entryFor(draft)

  // What each keyword stands for.
  const threads = new Map(threadList(next).map((t) => [key(t.name), t.id]))
  const threadFor = (name: string): Id => {
    const known = threads.get(key(name))
    if (known) return known
    const made = addThread(next, name)
    next = made.project
    threads.set(key(name), made.id)
    return made.id
  }
  const roles = new Map((plan.keywords ?? []).map((k) => [k.name, k.role]))
  const threadsOf = (keywords: string[] = []) => [...new Set(keywords.filter((k) => roles.get(k) === 'thread').map(threadFor))]
  const entriesOf = (keywords: string[] = []) =>
    keywords.flatMap((k) => {
      const role = roles.get(k)
      return role && role !== 'thread' && role !== 'skip' ? [entryFor({ kind: role, name: k }).id] : []
    })

  const links: Relationship[] = []
  const linked = new Set(next.relationships.map((r) => `${r.from}>${r.to}`))
  const link = (from: Id, to: Id) => {
    if (linked.has(`${from}>${to}`)) return
    linked.add(`${from}>${to}`)
    links.push({ id: newId('rel'), from, to, label: '' })
  }

  // A part starts where the chapters' part changes.
  const parts: Part[] = []
  let last: string | undefined

  const chapters: Chapter[] = plan.chapters.map((c) => {
    const id = newId('ch')
    if (c.part && c.part !== last) parts.push(newPart(c.part))
    last = c.part ?? last
    const sceneThreads = Object.fromEntries(Object.entries(c.sceneKeywords ?? {}).map(([scene, ks]) => [scene, threadsOf(ks)]).filter(([, ids]) => ids.length))
    const chapterThreads = threadsOf(c.keywords)
    for (const entry of entriesOf([...(c.keywords ?? []), ...Object.values(c.sceneKeywords ?? {}).flat()])) link(id, entry)
    for (const text of c.notes ?? []) {
      const noteId = newId('nt')
      next.notes![noteId] = { id: noteId, text }
      link(id, noteId)
    }
    return {
      id,
      title: c.title,
      synopsis: c.synopsis ?? '',
      status: c.status ?? 'draft',
      content: c.content,
      wordCount: c.wordCount,
      ...(parts.length && { part: parts[parts.length - 1].id }),
      ...(c.sceneSummaries && Object.keys(c.sceneSummaries).length && { sceneSummaries: c.sceneSummaries }),
      ...(chapterThreads.length && { threads: chapterThreads }),
      ...(Object.keys(sceneThreads).length && { sceneThreads }),
    }
  })

  for (const text of plan.notes ?? []) {
    const noteId = newId('nt')
    next.notes![noteId] = { id: noteId, text }
  }

  const research = (plan.research ?? []).map((r) =>
    r.kind === 'image' ? newResearchItem({ kind: 'image', text: r.title, image: r.image }) : newResearchItem({ kind: 'quote', text: r.text, source: r.title }),
  )

  next = {
    ...next,
    chapterOrder: [...next.chapterOrder, ...chapters.map((c) => c.id)],
    chapters: { ...next.chapters, ...Object.fromEntries(chapters.map((c) => [c.id, c])) },
    relationships: [...next.relationships, ...links],
    ...(parts.length && { parts: [...(next.parts ?? []), ...parts] }),
    ...(research.length && { research: [...(next.research ?? []), ...research] }),
    ...(plan.images && Object.keys(plan.images).length && { images: { ...next.images, ...plan.images } }),
  }
  if (!Object.keys(next.notes ?? {}).length) {
    const { notes: _none, ...rest } = next
    next = rest
  }
  return { project: next, firstChapter: chapters[0]?.id ?? null }
}
