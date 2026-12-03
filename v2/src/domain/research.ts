/**
 * The research shelf: quotes, images and links the writer keeps for the book,
 * each attached to the codex entries and chapters it's for. Kept beside the
 * codex, not in it: research isn't the story, so it's never counted as story
 * facts, and never sent to the companion.
 *
 * Pure list editing here; images are stored with the project's other images
 * (`Project.images`) and dropped once no item shows them.
 */
import { newId, type Id, type Project, type ResearchItem, type ResearchKind } from './types'

/** What a new item starts with: its kind and whatever it was made from. */
export type ResearchDraft = Pick<ResearchItem, 'kind'> & Partial<Pick<ResearchItem, 'text' | 'source' | 'url' | 'image' | 'attachedTo'>>

/** A new item for the shelf, added now. */
export function newResearchItem(draft: ResearchDraft, now = new Date()): ResearchItem {
  const { kind, text = '', source, url, image, attachedTo = [] } = draft
  return {
    id: newId('rs'),
    kind,
    text: text.trim(),
    ...(source?.trim() && { source: source.trim() }),
    ...(url && { url }),
    ...(image && { image }),
    attachedTo: [...new Set(attachedTo)],
    added: now.toISOString(),
  }
}

/** The shelf, newest last (empty when there's none). */
export function researchOf(project: Pick<Project, 'research'>): ResearchItem[] {
  return project.research ?? []
}

/** The project with an item put on the shelf (last, as the newest). */
export function addResearch(project: Project, item: ResearchItem): Project {
  return { ...project, research: [...researchOf(project), item] }
}

/** The project with an item changed. Text and source are trimmed; an empty source is removed. */
export function updateResearch(project: Project, id: Id, patch: Partial<Pick<ResearchItem, 'text' | 'source' | 'url'>>): Project {
  return {
    ...project,
    research: researchOf(project).map((item) => {
      if (item.id !== id) return item
      const next = { ...item, ...patch }
      if (patch.text !== undefined) next.text = patch.text.trim()
      if (patch.source !== undefined) {
        const source = patch.source.trim()
        if (source) next.source = source
        else delete next.source
      }
      return next
    }),
  }
}

/** The project without an item (its image, if no one else shows it, is dropped by the store). */
export function removeResearch(project: Project, id: Id): Project {
  const research = researchOf(project).filter((r) => r.id !== id)
  return { ...project, research: research.length ? research : undefined }
}

/** The project with an item attached to an entry or chapter (no-op if it already is). */
export function attachResearch(project: Project, id: Id, targetId: Id): Project {
  return {
    ...project,
    research: researchOf(project).map((r) => (r.id === id && !r.attachedTo.includes(targetId) ? { ...r, attachedTo: [...r.attachedTo, targetId] } : r)),
  }
}

/** The project with an item no longer attached to an entry or chapter. */
export function detachResearch(project: Project, id: Id, targetId: Id): Project {
  return {
    ...project,
    research: researchOf(project).map((r) => (r.id === id ? { ...r, attachedTo: r.attachedTo.filter((t) => t !== targetId) } : r)),
  }
}

/**
 * What an item is attached to that still exists (an entry or chapter deleted
 * since is skipped, so undoing the delete brings the attachment back). In a
 * series, chapters of the other books count too: the shelf is the series'.
 */
export function attachmentsOf(project: Pick<Project, 'codex' | 'chapters'> & Partial<Pick<Project, 'series'>>, item: ResearchItem): Id[] {
  const elsewhere = (id: Id) => !!project.series?.books.some((b) => b.chapters.some((c) => c.id === id))
  return item.attachedTo.filter((id) => project.codex[id] || project.chapters[id] || elsewhere(id))
}

/** The items attached to an entry or chapter, newest first. */
export function researchFor(project: Pick<Project, 'research'>, targetId: Id): ResearchItem[] {
  return researchOf(project)
    .filter((r) => r.attachedTo.includes(targetId))
    .reverse()
}

/** Which items the shelf shows: all, those attached to one entry or chapter, or those attached to nothing. */
export type ResearchFilter = { type: 'all' } | { type: 'for'; id: Id } | { type: 'loose' }

/**
 * The items a filter and a search show, newest first. The search looks in the
 * text, source and address, ignoring case.
 */
export function shelfItems(project: Pick<Project, 'research' | 'codex' | 'chapters'> & Partial<Pick<Project, 'series'>>, filter: ResearchFilter, query = ''): ResearchItem[] {
  const q = query.trim().toLowerCase()
  return researchOf(project)
    .filter((r) => {
      if (filter.type === 'for' && !r.attachedTo.includes(filter.id)) return false
      if (filter.type === 'loose' && attachmentsOf(project, r).length > 0) return false
      return !q || [r.text, r.source, r.url].some((s) => s?.toLowerCase().includes(q))
    })
    .reverse()
}

/**
 * A link's address as typed, made whole: "example.com/page" gains "https://".
 * @returns The address, or null when it isn't a web address (only http and https open).
 */
export function cleanUrl(input: string): string | null {
  const typed = input.trim()
  if (!typed || /\s/.test(typed)) return null
  const withScheme = /^[a-z][a-z\d+.-]*:/i.test(typed) ? typed : `https://${typed.replace(/^\/+/, '')}`
  let url: URL
  try {
    url = new URL(withScheme)
  } catch {
    return null
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
  // A host needs a dot (example.com) unless it's localhost: "notes" alone is a typo, not a site.
  if (!url.hostname.includes('.') && url.hostname !== 'localhost') return null
  return url.href
}

/** A link's site, for showing beside its title: "en.wikipedia.org" (without "www."). */
export function linkSite(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

/** What a kind of item is called, for buttons and screen readers. */
export const RESEARCH_KIND_LABELS: Record<ResearchKind, string> = { quote: 'Quote', image: 'Image', link: 'Link' }

/** How an item reads in one short line (a quote's start, a link's title or site, an image's caption). */
export function researchLabel(item: ResearchItem, max = 60): string {
  const text = item.text || (item.url ? linkSite(item.url) : '') || (item.kind === 'image' ? 'Image' : '')
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > max ? `${flat.slice(0, max - 1).trimEnd()}…` : flat
}
