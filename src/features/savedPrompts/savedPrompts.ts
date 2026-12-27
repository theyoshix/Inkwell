/**
 * Saved prompts: requests the writer makes often, each with a name and what
 * it works on. A message that is only a prompt's name asks it ("punch up",
 * "/punch up"), as does picking it in the command palette. The pure parts:
 * reading them, checking a name, and telling when a message calls one.
 */

/** What goes along with the request. */
export type PromptScope = 'chapter' | 'selection' | 'none'

/** One of the writer's own requests. Kept on this computer, for every book. */
export interface SavedPrompt {
  id: string
  name: string
  /** What the companion is asked. */
  text: string
  on: PromptScope
  /** The answer is prose to put in the chapter, not talk: it comes as a draft card. */
  draft?: boolean
}

/** What a prompt works on, as the editor lists it. */
export const PROMPT_SCOPES: readonly { value: PromptScope; label: string }[] = [
  { value: 'chapter', label: 'The open chapter' },
  { value: 'selection', label: 'The selected passage' },
  { value: 'none', label: 'Nothing in particular' },
]

/** Longest name kept. */
export const NAME_MAX = 40
/** Longest request kept. */
export const TEXT_MAX = 4000

/** Names that are Inkwell's own questions, never a prompt's. */
const RESERVED = new Set(['help', 'what can you do'])

/** A name or message for comparing: case, curly quotes, extra spaces and closing punctuation (dictation adds a full stop) don't matter. */
export function plain(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[\s.!?…,]+$/, '')
}

/** Why a name can't be used, or null when it can. */
export function nameProblem(name: string, prompts: readonly SavedPrompt[], id?: string): string | null {
  const key = plain(name)
  if (!/[\p{L}\p{N}]/u.test(key)) return 'Give it a name to call it by.'
  if (/^\//.test(key) || key.includes(':')) return 'Leave out slashes and colons: they’re for calling it.'
  if (RESERVED.has(key)) return `“${name.trim()}” is Inkwell’s own. Pick another name.`
  if (prompts.some((p) => p.id !== id && plain(p.name) === key)) return 'Another prompt has that name.'
  return null
}

/** A message that calls a prompt: which one, and anything added to it. */
export interface PromptCall {
  prompt: SavedPrompt
  extra: string
}

/**
 * The prompt a message calls, or null when it's just a message. Only the
 * whole name counts, so mentioning one in a sentence never sets it off. More
 * can follow a colon ("Punch up: only the ending"), or a slash's name
 * ("/punch up only the ending").
 */
export function calledPrompt(message: string, prompts: readonly SavedPrompt[]): PromptCall | null {
  const slash = /^\s*\//.test(message)
  const said = message.trim().replace(/^\/\s*/, '')
  const whole = prompts.find((p) => plain(p.name) === plain(said))
  if (whole) return { prompt: whole, extra: '' }
  const colon = said.indexOf(':')
  if (colon > 0) {
    const named = prompts.find((p) => plain(p.name) === plain(said.slice(0, colon)))
    if (named) return { prompt: named, extra: said.slice(colon + 1).trim() }
  }
  if (!slash) return null
  // The longest name first, so "/punch up harder" isn't taken for "punch up".
  const words = said.replace(/\s+/g, ' ')
  const started = [...prompts].sort((a, b) => b.name.length - a.name.length).find((p) => plain(words).startsWith(`${plain(p.name)} `))
  return started ? { prompt: started, extra: words.slice(started.name.replace(/\s+/g, ' ').trim().replace(/[\s.!?…,]+$/, '').length).trim() } : null
}

/** Saved prompts as read back, dropping anything malformed. */
export function readSavedPrompts(value: unknown): SavedPrompt[] {
  if (!Array.isArray(value)) return []
  const out: SavedPrompt[] = []
  for (const v of value) {
    const o = v && typeof v === 'object' ? (v as Record<string, unknown>) : {}
    if (typeof o.id !== 'string' || typeof o.name !== 'string' || typeof o.text !== 'string') continue
    if (!o.text.trim() || out.some((p) => p.id === o.id) || nameProblem(o.name, out)) continue
    const on = PROMPT_SCOPES.some((s) => s.value === o.on) ? (o.on as PromptScope) : 'none'
    out.push({ id: o.id, name: o.name, text: o.text, on, ...(o.draft === true && { draft: true }) })
  }
  return out
}
