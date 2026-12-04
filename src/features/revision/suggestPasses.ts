/**
 * The companion suggesting revision passes and checklist items for this book:
 * the prompt (the title, chapter synopses and the passes already set up,
 * never the prose) and reading the reply. Suggestions are only offered.
 */
import type { Project } from '@/domain/types'
import type { ChatMessage } from '@/features/ai/providers'
import { extractJson } from '@/features/proofread/proofread'
import { passList } from './passes'

/** One suggested pass: a name and what to check. */
export interface PassSuggestion {
  name: string
  items: string[]
}

/** Most chapter synopses sent. */
const SYNOPSES_MAX = 40
/** Most passes and items read from a reply. */
const PASSES_MAX = 6
const ITEMS_MAX = 6

/** The messages asking for revision passes that suit this book. */
export function passMessages(project: Project): ChatMessage[] {
  const synopses = project.chapterOrder
    .flatMap((id, i) => {
      const c = project.chapters[id]
      return c?.synopsis.trim() ? [`${i + 1}. ${c.title}: ${c.synopsis.trim().replace(/\s+/g, ' ').slice(0, 300)}`] : []
    })
    .slice(0, SYNOPSES_MAX)
  const existing = passList(project)
  const system = [
    'You help a novelist plan their revision. Suggest revision passes: each one round of revising the whole book with one focus, and a short checklist of questions or tasks to apply to every chapter.',
    "Fit them to this book where you can (its genre, cast and what its chapters do), not just generic advice. Don't repeat passes the writer already has.",
    `Suggest 3 to ${PASSES_MAX} passes with 2 to 5 short checklist items each.`,
    'Reply with only a JSON array and no other text. Each item: {"name": "the pass, a few words", "items": ["a checklist item", "…"]}',
  ].join('\n')
  const user = [
    `The book: ${project.title.trim() || 'untitled'}`,
    synopses.length ? `Chapters:\n${synopses.join('\n')}` : 'No chapter synopses yet.',
    existing.length ? `Passes the writer already has: ${existing.map((p) => p.name).join(', ')}` : '',
  ]
    .filter(Boolean)
    .join('\n\n')
  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ]
}

/**
 * Read the reply: named passes with their items (blank and repeated ones
 * dropped), skipping names the project already has. Throws when the reply
 * isn't JSON.
 */
export function parsePassSuggestions(reply: string, project: Pick<Project, 'passes'>): PassSuggestion[] {
  const data = extractJson(reply)
  const list = Array.isArray(data) ? data : []
  const taken = new Set(passList(project).map((p) => p.name.trim().toLowerCase()))
  const out: PassSuggestion[] = []
  for (const item of list) {
    if (!item || typeof item !== 'object') continue
    const { name, items } = item as { name?: unknown; items?: unknown }
    if (typeof name !== 'string' || !name.trim() || taken.has(name.trim().toLowerCase())) continue
    const lines = Array.isArray(items) ? items.filter((t): t is string => typeof t === 'string').map((t) => t.trim()).filter(Boolean) : []
    taken.add(name.trim().toLowerCase())
    out.push({ name: name.trim(), items: [...new Set(lines)].slice(0, ITEMS_MAX) })
    if (out.length === PASSES_MAX) break
  }
  return out
}
