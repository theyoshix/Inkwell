/**
 * Codex names in the companion's replies: find the entries and chapters a
 * reply mentions (by name or alias), so the window can show them as chips
 * that jump to the card. Matching follows the same rules as "who appears
 * where": whole words, any case.
 */
import type { CodexKind, Id, Project } from '@/domain/types'

/** Something a reply can point at. */
export interface ReferenceTarget {
  id: Id
  /** A codex kind, or 'chapter'. */
  kind: CodexKind | 'chapter'
  /** Every name it goes by (name and aliases, or a chapter's title). */
  names: string[]
}

/** A piece of reply text: plain, or naming a target. */
export type ReplyPart = { text: string; ref?: undefined } | { text: string; ref: ReferenceTarget }

/** Names shorter than this are left alone ("Al", "Bo" match too much). */
const MIN_NAME = 3

/** The codex entries and chapters of a project, as targets. */
export function referenceTargets(project: Pick<Project, 'codex' | 'chapters' | 'chapterOrder'>): ReferenceTarget[] {
  return [
    ...Object.values(project.codex).map((e) => ({ id: e.id, kind: e.kind, names: [e.name, ...e.aliases] })),
    ...project.chapterOrder.flatMap((id) => (project.chapters[id] ? [{ id, kind: 'chapter' as const, names: [project.chapters[id].title] }] : [])),
  ]
}

const isUpper = (ch: string) => ch !== ch.toLowerCase()
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** A name found in some text: where it is and what it names. */
export interface NameMatch {
  from: number
  to: number
  target: ReferenceTarget
}

/**
 * Compile the targets' names once into a finder for any text. Longer names
 * win ("Captain Voss" over "Voss"); a name inside a word never counts, and a
 * capitalised name only counts capitalised ("Rain" isn't "the rain stopped";
 * a name written in lower case, like the alias "the captain", counts either
 * way). Names under three letters are left alone. Used by the companion's
 * replies and by names in the prose.
 */
export function createNameMatcher(targets: ReferenceTarget[]): (text: string) => NameMatch[] {
  const byName = new Map<string, { target: ReferenceTarget; name: string }>()
  for (const t of targets) {
    for (const raw of t.names) {
      const name = raw.trim()
      if (name.length >= MIN_NAME && !byName.has(name.toLowerCase())) byName.set(name.toLowerCase(), { target: t, name })
    }
  }
  if (byName.size === 0) return () => []
  const names = [...byName.keys()].sort((a, b) => b.length - a.length).map(escape)
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(?:${names.join('|')})(?![\\p{L}\\p{N}])`, 'giu')
  return (text) => {
    const out: NameMatch[] = []
    if (!text) return out
    for (const m of text.matchAll(re)) {
      const { target, name } = byName.get(m[0].toLowerCase())!
      if (isUpper(name[0]) && !isUpper(m[0][0])) continue
      out.push({ from: m.index, to: m.index + m[0].length, target })
    }
    return out
  }
}

/** Split `text` into plain parts and parts naming a target (see `createNameMatcher`). */
export function splitReferences(text: string, targets: ReferenceTarget[]): ReplyPart[] {
  const matches = createNameMatcher(targets)(text)
  if (matches.length === 0) return [{ text }]
  const parts: ReplyPart[] = []
  let last = 0
  for (const m of matches) {
    if (m.from > last) parts.push({ text: text.slice(last, m.from) })
    parts.push({ text: text.slice(m.from, m.to), ref: m.target })
    last = m.to
  }
  if (last < text.length) parts.push({ text: text.slice(last) })
  return parts
}
