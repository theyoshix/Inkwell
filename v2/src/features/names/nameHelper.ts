/**
 * The name helper: names that fit a culture or place, suggested by the model
 * and kept on the ideas board if the writer likes them. The pure parts: the
 * prompt and reading the reply.
 */
import type { CodexEntry, CodexKind, Project } from '@/domain/types'
import type { ChatMessage } from '@/features/ai/providers'
import { extractJson } from '@/features/proofread/proofread'

/** What the names are for. */
export type NameFor = 'person' | 'place' | 'thing' | 'group'

/** The choices for "a name for", in menu order. */
export const NAME_FOR: readonly { value: NameFor; label: string }[] = [
  { value: 'person', label: 'A person' },
  { value: 'place', label: 'A place' },
  { value: 'thing', label: 'A thing' },
  { value: 'group', label: 'A group or faction' },
]

/** The codex kind a name for this becomes, when it's promoted. */
export const KIND_FOR: Record<NameFor, CodexKind> = { person: 'character', place: 'location', thing: 'item', group: 'faction' }

/** One suggestion: the name, and a few words on why it fits. */
export interface NameIdea {
  name: string
  note: string
}

/** What the writer asked for. */
export interface NameRequest {
  for: NameFor
  /** The culture, place or people the names should fit ("Hollowmere, a drowned marsh town"). */
  fits: string
  /** How they should sound ("harsh, old, short"). Optional. */
  feel: string
  count: number
}

/** Most names from the story sent as examples of its style. */
const EXAMPLES_MAX = 40

/** Most suggestions in one go. */
export const NAMES_MAX = 12

/** A codex entry whose name or alias is what the writer typed into "fits", if any. */
export function entryFor(project: Project, fits: string): CodexEntry | undefined {
  const key = fits.trim().toLowerCase().split(/[,:;(]/)[0].trim()
  if (!key) return undefined
  return Object.values(project.codex).find((e) => [e.name, ...e.aliases].some((n) => n.toLowerCase() === key))
}

/**
 * The messages for one request.
 * @param avoid - Names to steer clear of: the story's own, and ones already suggested.
 */
export function nameMessages(project: Project, req: NameRequest, avoid: string[] = []): ChatMessage[] {
  const entry = entryFor(project, req.fits)
  const own = Object.values(project.codex).map((e) => e.name)
  const what = NAME_FOR.find((f) => f.value === req.for)?.label.toLowerCase() ?? 'a person'
  const system = [
    "You help a novelist find names. Suggest names that sound like they belong to the culture or place described, consistent with each other and with the story's existing names.",
    'Avoid real famous people, well-known fictional names, and names that are only a common word.',
    'Reply with only a JSON array and no other text. Each item: {"name": "the name", "note": "a few words: its sound, meaning or why it fits"}',
  ].join('\n')
  const user = [
    `Suggest ${Math.min(Math.max(1, req.count), NAMES_MAX)} names for ${what}.`,
    req.fits.trim() ? `They should fit: ${req.fits.trim()}` : '',
    entry?.summary ? `About ${entry.name}: ${entry.summary}` : '',
    req.feel.trim() ? `How they should feel: ${req.feel.trim()}` : '',
    own.length ? `Names already in the story (for style): ${own.slice(0, EXAMPLES_MAX).join(', ')}` : '',
    avoid.length ? `Don't repeat these: ${avoid.slice(0, 80).join(', ')}` : '',
  ].filter(Boolean)
  return [
    { role: 'system', content: system },
    { role: 'user', content: user.join('\n') },
  ]
}

/**
 * Read the reply into names, dropping repeats (of each other, of the story's
 * names, of `avoid`) and malformed items. Accepts a bare array, `{ "names": [...] }`,
 * or plain strings.
 * @throws if no JSON can be found at all.
 */
export function parseNames(reply: string, avoid: string[] = []): NameIdea[] {
  const data = extractJson(reply)
  const list = Array.isArray(data) ? data : Array.isArray((data as { names?: unknown })?.names) ? (data as { names: unknown[] }).names : []
  const seen = new Set(avoid.map((n) => n.toLowerCase()))
  const out: NameIdea[] = []
  for (const item of list) {
    const o = typeof item === 'string' ? { name: item } : item && typeof item === 'object' ? (item as Record<string, unknown>) : null
    const name = typeof o?.name === 'string' ? o.name.trim().replace(/^["'“”]+|["'“”.]+$/g, '') : ''
    const note = typeof o?.note === 'string' ? o.note.trim() : typeof o?.meaning === 'string' ? o.meaning.trim() : ''
    if (!name || name.length > 60 || seen.has(name.toLowerCase())) continue
    seen.add(name.toLowerCase())
    out.push({ name, note })
    if (out.length === NAMES_MAX) break
  }
  return out
}

/** A name as an idea card's text: the name, then its note. */
export function ideaText(idea: NameIdea): string {
  return idea.note ? `${idea.name}\n${idea.note}` : idea.name
}
