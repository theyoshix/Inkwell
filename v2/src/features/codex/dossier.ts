/**
 * What an entry's dossier shows beyond its own fields: where it appears in
 * the book, and which details are worth suggesting for its kind. Pure, so the
 * inspector and the floating cards share one tested source.
 */
import type { CodexEntry, CodexKind, Id, Project } from '@/domain/types'
import type { Appearances } from '@/features/canvas/storyMap'
import { docToText } from '@/lib/text/words'

/** Details worth having for each kind, offered as one-click adds (never forced). */
export const FIELD_SUGGESTIONS: Record<CodexKind, readonly string[]> = {
  character: ['Role', 'Goal', 'Fear', 'Voice', 'Appearance', 'Secret'],
  location: ['Climate', 'Who rules it', 'Mood', 'Landmarks', 'Dangers'],
  item: ['Owner', 'Power', 'Origin', 'Cost'],
  faction: ['Leader', 'Goal', 'Members', 'Allies', 'Enemies'],
  lore: ['Truth', 'What people believe', 'Origin'],
}

/** The suggestions an entry doesn't have yet. */
export function suggestedFields(entry: CodexEntry): string[] {
  const have = new Set(Object.keys(entry.fields).map((k) => k.toLowerCase()))
  return FIELD_SUGGESTIONS[entry.kind].filter((f) => !have.has(f.toLowerCase()))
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

// First mentions already found, per chapter object and set of names (a chapter object changes only when it's edited).
const firstMentions = new WeakMap<object, Map<string, { firstName: string; firstLine: string } | null>>()

/** Every chapter `entry` appears in, in book order, with how often and its first line there. */
export function appearancesOf(entry: CodexEntry, project: Project, apps: Appearances): Appearance[] {
  const names = [entry.name, ...entry.aliases].map((n) => n.trim()).filter(Boolean)
  if (names.length === 0) return []
  const namesKey = names.join('|')
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(?:${names.sort((a, b) => b.length - a.length).map(escape).join('|')})(?![\\p{L}\\p{N}])`, 'iu')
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
