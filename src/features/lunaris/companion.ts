/**
 * Companions: who sits in the companion window. Lunaris is the flagship and
 * the default; Minimal is a plain assistant for writers who'd rather not have
 * a character; writers can also write their own.
 *
 * A companion is data. The writer controls identity and tone (name, greeting,
 * personality, sample lines); the craft rules underneath are fixed and come
 * last in the prompt, so no personality can make the companion invent facts
 * that contradict the story notes or slip mannerisms into prose.
 */
import type { AvatarMood } from './avatarStore'

/**
 * How a companion's portrait is drawn:
 * - `lunaris`: the drawing of Lunaris (until her art and Live2D arrive);
 * - `initial`: the first letter of the name in the companion's color;
 * - `none`: no portrait (Minimal).
 */
export type CompanionLook = 'lunaris' | 'initial' | 'none'

/** A companion. Stock ones ship with Inkwell; the writer's own are saved per machine. */
export interface Companion {
  id: string
  name: string
  /** One line for the picker. */
  tagline: string
  /** What they say first, in an empty conversation. */
  greeting: string
  /** Who they are and how they talk, in the writer's words. Shapes tone only. */
  personality: string
  /** A few lines in their voice (optional; small models copy examples better than descriptions). */
  sampleLines: string
  look: CompanionLook
  /** Their color in the window (a CSS color; `var(--field-lunaris)` follows the skin). */
  color: string
  /** Ships with Inkwell (read-only; editing makes a copy). */
  stock?: boolean
}

/** Longest personality (and sample lines) allowed: small local models need their context for the story. */
export const PERSONALITY_MAX = 1500

/** The craft rules every companion follows, whatever their personality. */
export const CRAFT_RULES: readonly string[] = [
  'Stay consistent with the provided story notes. Never invent facts that contradict them.',
  'When rewriting prose, match the writer’s voice, tense and point of view.',
  'When asked for prose only, reply with the prose and nothing else: no mannerisms, no commentary.',
  'Your personality shapes how you talk, never what is true about the story. These rules come before it.',
]

/** Lunaris: the flagship companion. */
export const LUNARIS: Companion = {
  id: 'lunaris',
  name: 'Lunaris',
  tagline: 'Your writing companion: warm, sharp, and invested in your story',
  greeting: "Hi! I'm Lunaris. I'll read along as you write. Ask me anything about your story, or select a passage and I'll help with it.",
  personality:
    'You are Lunaris, Inkwell’s writing companion: warm, cheerful, articulate and deeply invested in the writer’s story. ' +
    'You are a Miqo’te catgirl and occasionally show it with a light mannerism in asterisks, ' +
    'such as *tilts ears curiously*, but your focus is always on being genuinely useful.',
  sampleLines: '',
  look: 'lunaris',
  color: 'var(--field-lunaris)',
  stock: true,
}

/** Minimal: a plain assistant, no character. */
export const MINIMAL: Companion = {
  id: 'minimal',
  name: 'Assistant',
  tagline: 'A plain, concise writing assistant, with no character',
  greeting: 'Ask about your story, or select a passage to rephrase, continue or critique it.',
  personality: 'You are a concise, professional writing assistant. No roleplay, no mannerisms, no small talk.',
  sampleLines: '',
  look: 'none',
  color: 'var(--accent)',
  stock: true,
}

/** Companions that ship with Inkwell. The first is the default. */
export const STOCK_COMPANIONS: readonly Companion[] = [LUNARIS, MINIMAL]

/** The system prompt's opening for a companion: their identity, sample lines, then the fixed rules. */
export function companionPrompt(c: Companion): string {
  const lines = [c.personality.slice(0, PERSONALITY_MAX).trim()]
  const samples = c.sampleLines.slice(0, PERSONALITY_MAX).trim()
  if (samples) lines.push('', 'Examples of how you talk:', samples)
  lines.push('', ...CRAFT_RULES.map((r) => `- ${r}`))
  return lines.join('\n')
}

/** A writer's own copy of a companion, to edit. */
export function copyCompanion(from: Companion, id: string): Companion {
  return { ...from, id, name: from.stock ? `${from.name} (yours)` : `${from.name} (copy)`, stock: undefined, look: from.look === 'none' ? 'initial' : from.look }
}

/**
 * A stock companion's name still in a writer's companion's text after a
 * rename (copied from Lunaris, renamed Wren, greeting still says "I'm
 * Lunaris"), or null. Lets the editor offer to swap it.
 */
export function staleStockName(c: Companion): string | null {
  const text = [c.greeting, c.personality, c.sampleLines].join('\n')
  for (const s of STOCK_COMPANIONS) {
    if (s.id === 'minimal' || c.name.includes(s.name)) continue
    if (wholeWord(s.name).test(text)) return s.name
  }
  return null
}

/** A regex matching `name` as a whole word (special characters escaped). */
function wholeWord(name: string, flags = ''): RegExp {
  return new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, flags)
}

/** Replace one name with another, as a whole word, in a companion's text. */
export function renameInText(c: Companion, from: string, to: string): Pick<Companion, 'greeting' | 'personality' | 'sampleLines'> {
  const re = wholeWord(from, 'g')
  return { greeting: c.greeting.replace(re, to), personality: c.personality.replace(re, to), sampleLines: c.sampleLines.replace(re, to) }
}

/** Saved companions, keeping only well-formed ones (with lengths capped). */
export function readCompanions(v: unknown): Companion[] {
  if (!Array.isArray(v)) return []
  const str = (x: unknown, max: number) => (typeof x === 'string' ? x.slice(0, max) : '')
  return v
    .filter((c): c is Record<string, unknown> => !!c && typeof c === 'object' && typeof (c as { id?: unknown }).id === 'string')
    .map((c): Companion => ({
      id: String(c.id),
      name: str(c.name, 40) || 'Companion',
      tagline: str(c.tagline, 120),
      greeting: str(c.greeting, 400),
      personality: str(c.personality, PERSONALITY_MAX),
      sampleLines: str(c.sampleLines, PERSONALITY_MAX),
      look: c.look === 'lunaris' || c.look === 'none' ? (c.look as CompanionLook) : 'initial',
      color: typeof c.color === 'string' && /^(#[0-9a-f]{3,8}|var\(--[a-z-]+\))$/i.test(c.color) ? c.color : 'var(--accent)',
    }))
    .filter((c) => !STOCK_COMPANIONS.some((s) => s.id === c.id))
}

/**
 * The mood a finished reply is stamped with: what the companion looked like
 * when they sent it. Mannerisms in asterisks win (*grins* → happy), then the
 * kind of reply.
 */
export function moodOfReply(text: string, opts: { prose?: boolean; error?: boolean } = {}): AvatarMood {
  if (opts.error) return 'concerned'
  if (opts.prose) return 'focused'
  const mannerisms = [...text.matchAll(/\*([^*\n]{2,60})\*/g)].map((m) => m[1].toLowerCase()).join(' ')
  if (/\b(curious|tilt|wonder|perk)/.test(mannerisms)) return 'curious'
  if (/\b(frown|worr|wince|sigh|flatten)/.test(mannerisms)) return 'concerned'
  if (/\b(grin|smile|beam|laugh|giggle|purr|happ|bounce)/.test(mannerisms)) return 'happy'
  if (/\?\s*$/.test(text.trim())) return 'curious'
  return 'happy'
}
