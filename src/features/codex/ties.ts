/**
 * An entry's links, gathered by who they're with: one tie per person, place
 * or chapter, however many links it has. Sorting and searching them, and
 * where two entries meet in the story. Pure (DossierLinks draws it).
 */
import { linkKindsOf, linkKindInfo, type LinkKindInfo, type LinkKindSource } from '@/domain/linkKinds'
import type { Chapter, CodexEntry, Id, Project, Relationship } from '@/domain/types'
import type { Appearances } from '@/features/canvas/storyMap'
import { foldName } from '@/lib/text/pickNames'
import { docToText } from '@/lib/text/words'
import { nameFinder } from './dossier'

/** Everything that links an entry with one other card, the top link first. */
export interface Tie {
  otherId: Id
  links: Relationship[]
}

/** An entry's ties, in the order they were first made. */
export function tiesOf(project: Pick<Project, 'relationships'>, entryId: Id): Tie[] {
  const ties = new Map<Id, Relationship[]>()
  for (const r of project.relationships) {
    const other = r.from === entryId ? r.to : r.to === entryId ? r.from : null
    if (other) ties.set(other, [...(ties.get(other) ?? []), r])
  }
  return [...ties].map(([otherId, links]) => ({ otherId, links }))
}

/** Ties in the writer's own order (`CodexEntry.linkOrder`); any not in it come after, as they were. */
export function inOrder(ties: Tie[], order: Id[] = []): Tie[] {
  const at = new Map(order.map((id, i) => [id, i]))
  const place = (t: Tie) => at.get(t.otherId) ?? order.length
  return ties.toSorted((a, b) => place(a) - place(b))
}

/** A list with the item at one place moved to another. */
export function movedTo<T>(list: T[], from: number, to: number): T[] {
  const rest = list.toSpliced(from, 1)
  return rest.toSpliced(to, 0, list[from])
}

/** What a link says, or its kind when it has no words; empty for a plain link without any. */
export function linkWords(project: LinkKindSource, rel: Relationship): string {
  return rel.label.trim() || (rel.kind ? linkKindInfo(project, rel.kind).label : '')
}

/** A tie in a few words: its top link (or the first that says anything), and how many more there are ("sisters +2"). */
export function tieSummary(project: LinkKindSource, tie: Tie): string {
  const more = tie.links.length - 1
  return [tie.links.map((r) => linkWords(project, r)).find(Boolean), more ? `+${more}` : ''].filter(Boolean).join(' ')
}

/** Whether a tie fits a search: by the other card's name, by what any of its links says anywhere in the story, or by the note on them. */
export function tieFits(project: LinkKindSource, tie: Tie, name: string, query: string): boolean {
  const typed = foldName(query)
  return !typed || foldName(name).includes(typed) || tie.links.some((r) => foldName([linkWords(project, r), ...(r.steps ?? []).map((s) => s.label), r.note].join('\n')).includes(typed))
}

/** How ties are ordered: the writer's own order (as they were made, until some are moved), by chapters together, or under each kind of link. */
export type TieSort = 'order' | 'together' | 'kind'

/** Ties that belong together, under a kind of link if they're sorted by one. */
export interface TieGroup {
  kind?: LinkKindInfo
  ties: Tie[]
}

/**
 * Put ties in order. By kind, each goes under the kind of its first link that
 * has one, and plain ones come last.
 * @param together - How many chapters the entry shares with each other card.
 */
export function sortTies(project: LinkKindSource, ties: Tie[], sort: TieSort, together: (otherId: Id) => number): TieGroup[] {
  if (sort === 'order') return [{ ties }]
  if (sort === 'together') return [{ ties: ties.toSorted((a, b) => together(b.otherId) - together(a.otherId)) }]
  const [plain, ...kinds] = linkKindsOf(project)
  const kindOf = (t: Tie) => linkKindInfo(project, t.links.find((r) => r.kind)?.kind).id
  return [...kinds, plain].map((kind) => ({ kind, ties: ties.filter((t) => kindOf(t) === kind.id) })).filter((g) => g.ties.length > 0)
}

/** One chapter of the book, and which of two entries it has. */
export interface PairChapter {
  chapterId: Id
  /** Position in the book (0-based). */
  index: number
  title: string
  who: 'both' | 'first' | 'second' | 'neither'
}

/** Every chapter in order, and which of two entries each one names. */
export function pairChapters(project: Pick<Project, 'chapterOrder' | 'chapters'>, apps: Appearances, a: Id, b: Id): PairChapter[] {
  return project.chapterOrder.flatMap((chapterId, index): PairChapter[] => {
    const chapter = project.chapters[chapterId]
    if (!chapter) return []
    const first = !!apps.counts[a]?.[chapterId]
    const second = !!apps.counts[b]?.[chapterId]
    return [{ chapterId, index, title: chapter.title, who: first && second ? 'both' : first ? 'first' : second ? 'second' : 'neither' }]
  })
}

/** Where two entries are first named in the same paragraph. */
export interface Meeting {
  /** The sentence (or the few) that names them both. */
  line: string
  /** The second one's name as it's written there, and which match of it in the chapter that is (0-based): where to open the chapter. */
  name: string
  nth: number
}

/** The most of a passage shown. */
const LONGEST = 190

/**
 * The first paragraph of a chapter that names two entries, cut down to the
 * sentences between their closest mentions. Null when no paragraph has both.
 */
export function meetingIn(chapter: Chapter, a: CodexEntry, b: CodexEntry): Meeting | null {
  const findA = nameFinder(a, 'giu')
  const findB = nameFinder(b, 'giu')
  if (!findA || !findB) return null
  const text = docToText(chapter.content)
  let at = 0
  for (const paragraph of text.split('\n')) {
    const as = [...paragraph.matchAll(findA)]
    const bs = as.length ? [...paragraph.matchAll(findB)] : []
    if (bs.length) {
      const pairs = as.flatMap((x) => bs.map((y) => ({ x, y, gap: Math.abs(x.index - y.index) })))
      // The very same words can't be both of them (a name inside another's).
      const near = pairs.filter((p) => p.gap > 0).toSorted((p, q) => p.gap - q.gap)[0]
      if (near) {
        const from = Math.min(near.x.index, near.y.index)
        const to = Math.max(near.x.index + near.x[0].length, near.y.index + near.y[0].length)
        const name = near.y[0]
        const before = text.slice(0, at + near.y.index)
        const nth = [...before.matchAll(nameFinder({ name, aliases: [] }, 'giu')!)].length
        return { line: passage(paragraph, from, to), name, nth }
      }
    }
    at += paragraph.length + 1
  }
  return null
}

/** The whole sentences around a stretch of a paragraph, cut with … when they run long. */
function passage(paragraph: string, from: number, to: number): string {
  const start = Math.max(0, paragraph.slice(0, from).search(/[^.!?]*$/))
  const rest = paragraph.slice(to).match(/^[^.!?]*[.!?]*[”’"')]*/)?.[0].length ?? 0
  // A closing quote left over from the sentence before isn't this one's.
  const lead = paragraph.slice(start).match(/^[\s”’)]*/)?.[0].length ?? 0
  const s = start + lead
  const e = to + rest
  if (e - s <= LONGEST) return paragraph.slice(s, e).trim()
  const spare = Math.max(0, LONGEST - (to - from))
  const cutFrom = Math.max(s, from - Math.floor(spare / 2))
  const cutTo = Math.min(e, Math.max(to, cutFrom + LONGEST))
  return `${cutFrom > s ? '…' : ''}${paragraph.slice(cutFrom, cutTo).trim()}${cutTo < e ? '…' : ''}`
}
