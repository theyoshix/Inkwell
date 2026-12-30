/**
 * What an entry's dossier shows beyond its own fields: where it appears in
 * the book, and which details are worth suggesting for it. Pure, so the
 * canvas panel and the floating cards share one tested source.
 */
import { kindInfo } from '@/domain/kinds'
import type { CodexEntry, Id, Project } from '@/domain/types'
import type { Appearances } from '@/features/canvas/storyMap'
import { foldName, nameScore, pickByName } from '@/lib/text/pickNames'
import { docToText } from '@/lib/text/words'

/**
 * The details worth having for an entry's kind (see `BUILTIN_KINDS`, or the
 * writer's own kind) that it doesn't have yet, offered as one-click adds
 * (never forced).
 */
export function suggestedFields(project: Pick<Project, 'kinds'>, entry: CodexEntry): string[] {
  const have = new Set(Object.keys(entry.fields).map((k) => k.toLowerCase()))
  return kindInfo(project, entry.kind).fields.filter((f) => !have.has(f.toLowerCase()))
}

/** Names for a new detail, as its name is typed. */
export interface DetailIdeas {
  /** The kind's usual details it doesn't have yet. */
  usual: string[]
  /** Ones the writer has given other entries of the kind, most used first. */
  elsewhere: string[]
  /** The detail typed, when the entry has it already. */
  existing: string | null
  /** The name typed, when it's none of the above: a new one. */
  fresh: string | null
}

/**
 * What to offer while a detail's name is typed: names whose words start that
 * way (not ones that merely hold it, so a name of the writer's own is seldom
 * outranked), and the name itself.
 */
export function detailIdeas(project: Pick<Project, 'kinds' | 'codex'>, entry: CodexEntry, query: string): DetailIdeas {
  const typed = query.trim().replace(/\s+/g, ' ')
  const fits = (name: string) => (nameScore(typed, name) ?? 0) >= (typed ? 2 : 0)
  const usual = suggestedFields(project, entry)
  const known = new Set([...Object.keys(entry.fields), ...usual].map(foldName))
  const uses = new Map<string, { name: string; count: number }>()
  for (const other of Object.values(project.codex)) {
    if (other.id === entry.id || other.kind !== entry.kind) continue
    for (const name of Object.keys(other.fields)) {
      const key = foldName(name)
      if (known.has(key)) continue
      const seen = uses.get(key)
      if (seen) seen.count += 1
      else uses.set(key, { name, count: 1 })
    }
  }
  const elsewhere = [...uses.values()].sort((a, b) => b.count - a.count).map((u) => u.name)
  const existing = typed ? (Object.keys(entry.fields).find((k) => foldName(k) === foldName(typed)) ?? null) : null
  const offered = [...usual, ...elsewhere].some((n) => foldName(n) === foldName(typed))
  return {
    usual: pickByName(typed, usual.filter(fits), (n) => [n]),
    elsewhere: pickByName(typed, elsewhere.filter(fits), (n) => [n]),
    existing,
    fresh: typed && !existing && !offered ? typed : null,
  }
}

/** One chapter an entry appears in. */
export interface Appearance {
  chapterId: Id
  /** Position in the book (0-based). */
  index: number
  title: string
  /** How many times it's mentioned there. */
  count: number
  /** The name or alias as first written there (what to search for to jump to it). */
  firstName: string
  /** The sentence it first appears in, trimmed to a line. */
  firstLine: string
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const LINE = 110

/** The sentence around `at` in `text`, trimmed to about a line, with … where cut. */
function sentenceAround(text: string, at: number, length: number): string {
  const before = text.slice(0, at)
  const start = Math.max(before.search(/[^.!?\n]*$/), 0)
  const rest = text.slice(at + length)
  const endRel = rest.search(/[.!?\n]/)
  const end = endRel === -1 ? text.length : at + length + endRel + 1
  let line = text.slice(start, end).trim()
  if (line.length > LINE) {
    // Keep the name in view: centre the cut on it.
    const nameAt = at - start
    const from = Math.max(0, Math.min(nameAt - 40, line.length - LINE))
    line = `${from > 0 ? '…' : ''}${line.slice(from, from + LINE).trim()}${from + LINE < line.length ? '…' : ''}`
  }
  return line
}

/** Finds an entry's names in prose, whole words only, the longest first; null without any. */
export function nameFinder(entry: Pick<CodexEntry, 'name' | 'aliases'>, flags = 'iu'): RegExp | null {
  const names = [entry.name, ...entry.aliases].map((n) => n.trim()).filter(Boolean)
  if (names.length === 0) return null
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${names.sort((a, b) => b.length - a.length).map(escape).join('|')})(?![\\p{L}\\p{N}])`, flags)
}

// First mentions already found, per chapter object and set of names (a chapter object changes only when it's edited).
const firstMentions = new WeakMap<object, Map<string, { firstName: string; firstLine: string } | null>>()

/** Every chapter `entry` appears in, in book order, with how often and its first line there. */
export function appearancesOf(entry: CodexEntry, project: Project, apps: Appearances): Appearance[] {
  const re = nameFinder(entry)
  if (!re) return []
  const namesKey = [entry.name, ...entry.aliases].join('|')
  return (apps.byEntry[entry.id] ?? [])
    .map((chapterId) => {
      const chapter = project.chapters[chapterId]
      const index = project.chapterOrder.indexOf(chapterId)
      if (!chapter || index === -1) return null
      let cache = firstMentions.get(chapter)
      if (!cache) firstMentions.set(chapter, (cache = new Map()))
      if (!cache.has(namesKey)) {
        const text = docToText(chapter.content)
        const m = re.exec(text)
        cache.set(namesKey, m ? { firstName: m[0], firstLine: sentenceAround(text, m.index, m[0].length) } : null)
      }
      const first = cache.get(namesKey)
      return {
        chapterId,
        index,
        title: chapter.title,
        count: apps.counts[entry.id]?.[chapterId] ?? 0,
        firstName: first?.firstName ?? entry.name,
        // Mentioned only in the title or synopsis: say so rather than show nothing.
        firstLine: first?.firstLine ?? (chapter.synopsis || chapter.title),
      }
    })
    .filter((a): a is Appearance => !!a)
    .sort((a, b) => a.index - b.index)
}

/** Longer than this, a detail is something to read, not a fact at a glance. */
const GLANCE = 28

/** The first few short details, for the line at a glance while the rest are folded away. */
export function factsAtAGlance(fields: Record<string, string>, most = 3): { name: string; value: string }[] {
  return Object.entries(fields)
    .map(([name, value]) => ({ name, value: value.trim() }))
    .filter((f) => f.value && f.value.length <= GLANCE && !f.value.includes('\n'))
    .slice(0, most)
}

/** The shape of a card's top: a portrait for somebody, a framed object for a thing, a wide view for a place and everything else. */
export type CardTop = 'portrait' | 'object' | 'view'

/** Which top a kind of entry has. */
export const topOf = (kind: string): CardTop => (kind === 'character' ? 'portrait' : kind === 'item' ? 'object' : 'view')
