/** What the codex panel lists: the book's entries under their kinds, narrowed by what's looked for. Pure. */
import { kindInfo, kindsOf, type KindInfo } from '@/domain/kinds'
import type { CodexEntry, CodexKind, Project } from '@/domain/types'

/** A kind and its entries, as the panel lists them. */
export interface CodexGroup {
  kind: KindInfo
  entries: CodexEntry[]
}

/** How well an entry answers a search: 0 its name starts so, 1 a name or other name has it, 2 its summary or details do, null not at all. */
function match(entry: CodexEntry, words: string): number | null {
  const has = (text: string) => text.toLowerCase().includes(words)
  if (entry.name.toLowerCase().startsWith(words)) return 0
  if (has(entry.name) || entry.aliases.some(has)) return 1
  return has(entry.summary) || Object.values(entry.fields).some(has) ? 2 : null
}

/**
 * The codex, by kind in menu order and by name within each (unnamed ones
 * last). With something looked for, only what has it, names before details.
 * Kinds with nothing to show are left out.
 */
export function codexGroups(project: Pick<Project, 'codex' | 'kinds'>, query = ''): CodexGroup[] {
  const words = query.trim().toLowerCase()
  const found = Object.values(project.codex)
    .flatMap((entry) => {
      const rank = words ? match(entry, words) : 0
      return rank === null ? [] : [{ entry, rank }]
    })
    .sort((a, b) => a.rank - b.rank || Number(!a.entry.name.trim()) - Number(!b.entry.name.trim()) || a.entry.name.localeCompare(b.entry.name, undefined, { numeric: true }))
  const byKind = new Map<CodexKind, CodexEntry[]>()
  for (const { entry } of found) byKind.set(entry.kind, [...(byKind.get(entry.kind) ?? []), entry])
  const known = kindsOf(project)
  // A kind the book no longer has comes last, rather than hiding its entries.
  const lost = [...byKind.keys()].filter((id) => !known.some((k) => k.id === id)).map((id) => kindInfo(project, id))
  return [...known, ...lost].flatMap((kind) => (byKind.has(kind.id) ? [{ kind, entries: byKind.get(kind.id)! }] : []))
}
