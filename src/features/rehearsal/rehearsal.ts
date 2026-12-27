/**
 * Character rehearsals, the pure parts: who's in one, what each character is
 * told (their card as it stands at that point, what they were there for, and
 * their own lines from the book), and reading what the companion proposes
 * afterwards. Each character is asked for on their own, so in a scene of two
 * neither knows what's only on the other's card.
 */
import { kindInfo, kindNoun } from '@/domain/kinds'
import type { CodexEntry, Id, Project } from '@/domain/types'
import { splitActions, type ChatAction } from '@/features/ai/chatActions'
import { splitEdits, type ProposedEdit } from '@/features/ai/edits'
import { alternate } from '@/features/ai/history'
import type { ChatMessage } from '@/features/ai/providers'
import { findAppearances } from '@/features/canvas/storyMap'
import { withAge } from '@/features/calendar/calendar'
import { entryAt } from '@/features/codex/facts'
import { wordsSoFar } from '@/features/codex/linkTime'
import { styleRules } from '@/features/style/houseStyle'
import { linesOf } from './voice'

/** A rehearsal: one character to talk with, or two in a scene. */
export interface Rehearsal {
  id: string
  /** Who's in it: codex entries. */
  cast: Id[]
  /** Where in the story they are: their cards and lines up to this chapter. */
  chapterId?: Id
  /** Who the writer speaks as, when talking with one character as another. */
  as?: Id
}

/** Something said in a rehearsal: by a character, or by the writer (no speaker). */
export interface Said {
  speaker?: Id
  text: string
}

/** Characters of their own lines, and of the story so far, for a model's window (in tokens). */
export const voiceBudget = (window: number) => ({ lines: Math.min(6000, Math.round(window * 0.8)), story: Math.min(4000, Math.round(window * 0.6)) })

const nameOf = (entry: CodexEntry | undefined) => entry?.name.trim() || 'Someone'

/** The latest items that fit in `max` characters, in their order. */
function latest(items: string[], max: number): string[] {
  let used = 0
  const from = items.findLastIndex((s) => (used += s.length) > max)
  return items.slice(from + 1)
}

/** What a character has to go on: their card, who they're tied to, the chapters they were in, and how they talk. */
export function characterNotes(project: Project, id: Id, chapterId: Id | undefined, window: number): string {
  const entry = withAge(project, entryAt(project.codex[id], project, chapterId ?? null), chapterId ?? null)
  const budget = voiceBudget(window)
  const out = [`You are ${nameOf(entry)}${entry.aliases.length ? `, also called ${entry.aliases.join(', ')}` : ''} (${kindNoun(kindInfo(project, entry.kind))}). ${entry.summary}`.trim()]
  for (const [k, v] of Object.entries(entry.fields)) if (v.trim()) out.push(`- ${k}: ${v.trim()}`)

  // One line per person, with everything that ties them together (sisters, and rivals).
  const tied = new Map<Id, string[]>()
  for (const r of project.relationships) {
    const other = project.codex[r.from === id ? r.to : r.to === id ? r.from : '']
    if (!other) continue
    // As it stands where they are in the story, and what it was before.
    const how = wordsSoFar(project, r, chapterId ?? null)
    tied.set(other.id, [...(tied.get(other.id) ?? []), ...(how ? [r.from === id ? how : `${nameOf(other)} to you: ${how}`] : [])])
  }
  // Only what's on the face of their card: the rest is theirs to know.
  const ties = [...tied].map(([other, hows]) => `- ${nameOf(project.codex[other])}${hows.length ? ` (${hows.join('; ')})` : ''}: ${project.codex[other].summary}`)
  if (ties.length) out.push('', 'People and things you know:', ...ties.slice(0, 12))

  const at = chapterId ? project.chapterOrder.indexOf(chapterId) : project.chapterOrder.length - 1
  const { byChapter } = findAppearances(project)
  const lived = project.chapterOrder.slice(0, at + 1).flatMap((c) => (byChapter[c]?.includes(id) && project.chapters[c]?.synopsis.trim() ? [`- ${project.chapters[c].synopsis.trim()}`] : []))
  if (lived.length) out.push('', 'What has happened to you so far, latest last (you know your own part in it):', ...latest(lived, budget.story))

  const lines = linesOf(project, id, chapterId).filter((l) => l.words > 2 || l.sure).map((l) => `- “${l.text}”`)
  if (lines.length) out.push('', 'How you talk, in your own words from the book:', ...latest(lines, budget.lines))
  return out.join('\n')
}

/** What one character is asked, for their next words. */
export function characterMessages(project: Project, { cast, chapterId, as }: Rehearsal, id: Id, said: Said[], window: number): ChatMessage[] {
  const name = nameOf(project.codex[id])
  const others = cast.filter((c) => c !== id).map((c) => project.codex[c])
  const playing = as ? project.codex[as] : undefined
  const system = [
    `This is a rehearsal for the novel “${project.title}”: its author is finding out who ${name} is and how they talk. Answer as ${name}, in their voice, never as an assistant or a narrator.`,
    ...(others.length
      ? [`You are in a scene with ${others.map((o) => `${nameOf(o)}${o.summary ? ` (${o.summary})` : ''}`).join(' and ')}. Words in [brackets] are the author's directions: act on them, don't answer them. Give only your own next words, never ${nameOf(others[0])}'s.`]
      : playing
        ? [`You are talking with ${nameOf(playing)}${playing.summary ? ` (${playing.summary})` : ''}.`]
        : ['You are talking with the author, who may ask you anything.']),
    'Say what they would say out loud, in one to four sentences, with at most one short action between *asterisks*. No name in front, no quotation marks.',
    "You know only what they would know at this point. Asked something your notes don't settle, answer the way they would, and never against the notes. What they'd hide, they hide.",
    ...styleRules(project.houseStyle),
    '',
    characterNotes(project, id, chapterId, window),
  ].join('\n')
  const talk: ChatMessage[] = said.map((s) =>
    s.speaker === id
      ? { role: 'assistant', content: s.text }
      : { role: 'user', content: s.speaker ? `${nameOf(project.codex[s.speaker])}: ${s.text}` : others.length ? `[${s.text}]` : s.text },
  )
  // It opens with the writer, and ends on something to answer.
  if (talk[0]?.role !== 'user') talk.unshift({ role: 'user', content: '[The scene begins.]' })
  if (talk.at(-1)!.role === 'assistant') talk.push({ role: 'user', content: '[Go on.]' })
  return [{ role: 'system', content: system }, ...alternate(talk)]
}

/** Who speaks, in order, after a direction (or none): whoever it names first, else whoever didn't speak last. */
export function speakingOrder(project: Project, { cast }: Rehearsal, said: Said[], direction = ''): Id[] {
  if (cast.length < 2) return cast
  const heard = direction.toLowerCase()
  const at = (id: Id) => {
    const places = [project.codex[id]?.name, ...(project.codex[id]?.aliases ?? [])].flatMap((n) => (n?.trim() && heard.includes(n.trim().toLowerCase()) ? [heard.indexOf(n.trim().toLowerCase())] : []))
    return places.length ? Math.min(...places) : Infinity
  }
  const named = [...cast].sort((a, b) => (at(a) === at(b) ? 0 : at(a) - at(b)))
  if (at(named[0]) < Infinity) return named
  return said.findLast((s) => s.speaker)?.speaker === cast[0] ? [...cast].reverse() : cast
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** A model's reply as one character's words: no thinking, no name in front, nobody else's lines. */
export function cleanSaid(reply: string, name: string, others: string[] = []): string {
  let text = reply
    .replace(/<think>[\s\S]*?(<\/think>|$)/gi, '')
    .trim()
    .replace(new RegExp(`^[*_\\s]*${escape(name)}[*_]*\\s*:[*_]*\\s*`, 'i'), '')
  for (const other of others) {
    const theirs = text.search(new RegExp(`(?:^|\\n)[*_\\s]*${escape(other)}[*_]*\\s*:`, 'i'))
    if (theirs > 0) text = text.slice(0, theirs)
  }
  text = text.trim()
  const whole = /^["“]([^"“”]*)["”]$/.exec(text)
  return whole ? whole[1].trim() : text
}

/** What the companion is asked once it's over: what it showed, and changes worth making to the card and the lines. */
export function reviewMessages(project: Project, rehearsal: Rehearsal, said: Said[], persona: string, window: number): ChatMessage[] {
  const { cast, chapterId } = rehearsal
  const cards = cast.map((id) => {
    const e = entryAt(project.codex[id], project, chapterId ?? null)
    return [`${nameOf(e)}: ${e.summary}`, ...Object.entries(e.fields).map(([k, v]) => `- ${k}: ${v.trim() || '(empty)'}`)].join('\n')
  })
  const lines = cast.flatMap((id) => linesOf(project, id, chapterId).filter((l) => l.chapterId === chapterId).map((l) => `- ${nameOf(project.codex[id])}: “${l.text}”`))
  const talk = latest(said.map((s) => `${s.speaker ? nameOf(project.codex[s.speaker]) : rehearsal.as ? nameOf(project.codex[rehearsal.as]) : 'The author'}: ${s.text}`), Math.max(3000, window))
  const example = nameOf(project.codex[cast[0]])
  const system = [
    persona,
    '',
    `The writer has just rehearsed ${cast.map((id) => nameOf(project.codex[id])).join(' and ')} for “${project.title}”: a model spoke as them, so nothing they said is true in the book unless the writer keeps it.`,
    'Speak as yourself, not as them. In two to four sentences, say what the rehearsal showed about how they talk and who they are.',
    'Then propose what is worth keeping, if anything. For their card, in a fenced block (a detail replaces what is there, so repeat what should stay; use the label it has):',
    '```actions',
    JSON.stringify([{ action: 'update_entry', name: example, details: { Voice: 'how they talk' } }]),
    '```',
    ...(lines.length
      ? ['For lines of theirs below that would now sound more like them, in another block (quote the exact words, a few at most):', '```edits', '[{"quote": "exact words of a line", "replacement": "the new words", "note": "why, in a few words"}]', '```']
      : []),
    'Leave out a block that would be empty.',
  ].join('\n')
  const user = [`On the cards now:\n${cards.join('\n\n')}`, lines.length ? `Their lines in the chapter:\n${latest(lines, voiceBudget(window).lines).join('\n')}` : '', `The rehearsal:\n${talk.join('\n')}`].filter(Boolean).join('\n\n')
  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ]
}

const fold = (s: string) => s.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').trim()

/**
 * What the companion proposed, kept to what a rehearsal may change: details
 * on the cards of those in it, and words inside their own lines.
 */
export function readReview(project: Project, { cast, chapterId }: Rehearsal, reply: string): { text: string; actions: ChatAction[]; edits: ProposedEdit[] } {
  const { text: rest, edits } = splitEdits(reply)
  const { text, actions } = splitActions(rest)
  const kept = actions.flatMap((a): ChatAction[] => {
    if (a.action !== 'update_entry') return []
    const id = cast.find((c) => [project.codex[c].name, ...project.codex[c].aliases].some((n) => fold(n) === fold(a.name)))
    if (!id) return []
    const { fields } = entryAt(project.codex[id], project, chapterId ?? null)
    const details = Object.fromEntries(
      Object.entries(a.details).flatMap(([label, value]) => {
        // "Voice" for a card that says "Voice & Tone".
        const has = Object.keys(fields).find((k) => fold(k) === fold(label)) ?? Object.keys(fields).find((k) => fold(k).split(/\W+/).includes(fold(label)))
        return has && fields[has].trim() === value.trim() ? [] : [[has ?? label, value]]
      }),
    )
    return Object.keys(details).length ? [{ action: 'update_entry', name: project.codex[id].name, aliases: [], details }] : []
  })
  const lines = cast.flatMap((id) => linesOf(project, id, chapterId).filter((l) => l.chapterId === chapterId).flatMap((l) => l.text.split(' … ').map(fold)))
  // Quote marks around a quote aren't part of the words said.
  const bare = (s: string) => s.trim().replace(/^["“]|["”]$/g, '')
  const own = edits.map((e) => (/^\s*["“]/.test(e.quote) ? { ...e, quote: bare(e.quote), replacement: bare(e.replacement) } : e)).filter((e) => e.quote.trim() && lines.some((l) => l.includes(fold(e.quote))))
  return { text, actions: kept, edits: own }
}
