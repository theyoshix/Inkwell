/**
 * Reading the whole book for contradictions, dropped threads and plot holes,
 * the pure parts. A book is far longer than a model can take in, so:
 *
 * 1. each chapter is read in pieces, and what a later one could contradict,
 *    forget or leave unexplained is noted, with the words it rests on (kept
 *    in `Project.bookRead`, so only changed chapters are read again);
 * 2. the notes are compared, every group of chapters with every other;
 * 3. questions the story raises are followed through it to see which are
 *    never taken up;
 * 4. each find is checked against the passages themselves, and dropped if it
 *    doesn't hold.
 *
 * Notes carry short ids ("3a": chapter 3's first), so a reply points at notes
 * and never has to quote the book from memory.
 */
import type { BookFinding, BookRead, CodexEntry, FindingKind, FindingPlace, Id, Project, ReadNote } from '@/domain/types'
import { formatEntry } from '@/features/ai/context/buildContext'
import type { ChatMessage } from '@/features/ai/providers'
import { storyDate, withAge } from '@/features/calendar/calendar'
import { entryAt } from '@/features/codex/facts'
import { extractJson, locateQuote } from '@/features/proofread/proofread'
import { inPieces } from '@/features/synopsis/askSynopsis'
import { countWords, docToText } from '@/lib/text/words'

/** Most notes kept for a chapter: one per letter, near enough. */
const NOTES_MAX = 24
/** Most groups the notes are compared in. */
const GROUPS_MAX = 6
/** Most places a find points at. */
const PLACES_MAX = 4

/** A short fingerprint of a chapter's text, to tell whether it changed since it was read. */
export function textHash(text: string): string {
  let h = 5381
  for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0
  return `${text.length.toString(36)}-${h.toString(36)}`
}

/** A chapter's text as it's read. */
export const chapterText = (project: Pick<Project, 'chapters'>, id: Id) => (project.chapters[id] ? docToText(project.chapters[id].content).trim() : '')

/** Chapters with something written, and which of them have to be read (again). */
export function toRead(project: Project, fresh = false): { written: Id[]; changed: Id[] } {
  const written = project.chapterOrder.filter((id) => chapterText(project, id))
  return { written, changed: written.filter((id) => fresh || project.bookRead?.notes[id]?.hash !== textHash(chapterText(project, id))) }
}

/** A chapter in pieces the model can read one at a time, with room for the story notes and its reply. */
export const chapterPieces = (text: string, window: number) => inPieces(text, Math.min(24_000, Math.round(window * 1.6)))

/** "Chapter 3, “Ashfall”", with when it happens if the writer said. */
export function chapterLabel(project: Project, id: Id): string {
  const c = project.chapters[id]
  const when = [storyDate(project, c?.storyDay), c?.storyDay !== undefined && `day ${c.storyDay}`, c?.storyTime?.trim()].filter(Boolean).join(', ')
  return `Chapter ${project.chapterOrder.indexOf(id) + 1}, “${c?.title || 'Untitled'}”${when ? ` (${when})` : ''}`
}

/** Ask for the notes on one piece of a chapter. `names`: the codex entries that come up in it. */
export function noteMessages(about: { label: string; pov?: string; names: string[]; part: number; parts: number }, piece: string): ChatMessage[] {
  const most = Math.min(16, Math.max(10, Math.round(countWords(piece) / 200)))
  const system = [
    "You are reading a novel to check its continuity for its author, one piece at a time. Write down what a later chapter could contradict, forget or leave unexplained.",
    'Reply with only a JSON array and no other text. Each item:',
    '{"kind": "fact", "note": "one plain sentence, with names", "quote": "the exact words it rests on, copied from the text (3 to 12 words)"}',
    'The kinds:',
    '- "fact": something true in the story that could be got wrong later: looks, ages, dates, distances, what a room or place is like, where someone is, who has, gives away or uses which object, who knows what, injuries, deaths, how the world works',
    '- "event": something that happens and changes things',
    '- "open": a question, promise, threat, unopened letter or mystery the text raises',
    '- "close": one that it answers or settles',
    "What a character only says, thinks or lies about isn't a fact: say who says it.",
    `At most ${most} items, the most important first. Write them in the language of the text.`,
  ].join('\n')
  const user = [
    `${about.label}${about.parts > 1 ? `, part ${about.part} of ${about.parts}` : ''}${about.pov ? `\nSeen through: ${about.pov}` : ''}`,
    about.names.length ? `Names in it: ${about.names.join(', ')}` : '',
    `"""${piece}"""`,
  ]
  return [
    { role: 'system', content: system },
    { role: 'user', content: user.filter(Boolean).join('\n\n') },
  ]
}

/**
 * Ask where one piece of a chapter goes against the codex. Asked by itself:
 * small models that take notes at the same time pass over it.
 * @param cards - The codex entries that come up in the piece, as they stand there.
 */
export function clashMessages(label: string, cards: string[], piece: string): ChatMessage[] {
  const system = [
    "You check a novel against its author's own notes. Go through the notes one detail at a time (age, looks, places, who is what to whom) and see whether the passage says something different.",
    'Reply with only a JSON array and no other text, [] if nothing differs. Each item:',
    '{"kind": "card", "entry": "the name on the note", "note": "one plain sentence: what the note says, and what the passage says instead", "quote": "the exact words in the passage that differ (3 to 12 words)"}',
    "Something the passage merely doesn't mention, adds to, or says in other words is not a difference. At most 5. Write them in the language of the text.",
  ].join('\n')
  return [
    { role: 'system', content: system },
    { role: 'user', content: `The author's notes:\n${cards.join('\n')}\n\n${label}\n\n"""${piece}"""` },
  ]
}

const words = (v: unknown) => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '')
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s)

/** The list in a reply: a bare array, or the one inside an object. */
function listIn(reply: string): unknown[] {
  const data = extractJson(reply)
  if (Array.isArray(data)) return data
  const inside = data && typeof data === 'object' ? Object.values(data).find(Array.isArray) : undefined
  return inside ?? []
}
const objects = (reply: string) => listIn(reply).filter((o): o is Record<string, unknown> => !!o && typeof o === 'object' && !Array.isArray(o))

/** The quote as it stands in a text, a line at a time; '' when it isn't there. */
function quoteIn(text: string, quote: string): string {
  const wanted = quote.replace(/^["“”]|["“”]$/g, '').trim()
  if (wanted.length < 3) return ''
  for (const line of text.split('\n')) {
    const at = locateQuote(line, wanted)
    if (at) return line.slice(at.from, at.to)
  }
  return ''
}

const NOTE_KINDS = ['fact', 'event', 'open', 'close', 'card'] as const

/**
 * Read a reply into notes. Words that aren't in the text are left off their
 * note; a clash with a card needs both its words and its card.
 * @throws if no JSON can be found at all.
 */
export function parseReadNotes(reply: string, text: string, codex: CodexEntry[]): ReadNote[] {
  return objects(reply).flatMap((o): ReadNote[] => {
    const note = clip(words(o.note), 240)
    const said = words(o.kind).toLowerCase()
    const kind = NOTE_KINDS.find((k) => k === said) ?? 'fact'
    if (!note) return []
    const quote = quoteIn(text, words(o.quote))
    if (kind !== 'card') return [{ kind, note, quote }]
    const name = words(o.entry).toLowerCase()
    const entry = name ? codex.find((e) => [e.name, ...e.aliases].some((n) => n.trim().toLowerCase() === name)) : undefined
    return entry && quote ? [{ kind, note, quote, entryId: entry.id }] : []
  })
}

/** A chapter's notes from all its pieces, cut to what's kept: each piece keeps its most important. */
export function keepNotes(pieces: ReadNote[][]): ReadNote[] {
  const each = Math.max(1, Math.floor(NOTES_MAX / Math.max(1, pieces.length)))
  const full = pieces.flat().length <= NOTES_MAX ? pieces.flat() : pieces.flatMap((p) => p.slice(0, each))
  return full.slice(0, NOTES_MAX)
}

/** A note with its id and its chapter. */
interface Noted extends ReadNote {
  id: string
  chapterId: Id
}

/** Every note in the book in reading order, by its id ("3a"). */
export function allNotes(project: Project, read: BookRead): Map<string, Noted> {
  const out = new Map<string, Noted>()
  for (const [c, chapterId] of project.chapterOrder.entries()) {
    for (const [n, note] of (read.notes[chapterId]?.notes ?? []).entries()) {
      const id = `${c + 1}${String.fromCharCode(97 + n)}`
      out.set(id, { ...note, id, chapterId })
    }
  }
  return out
}

/** Characters of notes in a group: two groups fill about half the window. */
const groupChars = (window: number) => Math.min(40_000, Math.max(2000, window))

/** The notes as the model is shown them, in groups of whole chapters that fit its window. */
export interface NoteGroups {
  groups: string[]
  /** Some chapters' lesser notes had to be left out to fit. */
  trimmed: boolean
}

/** Put the notes in groups, chapter by chapter. On a small model a long book keeps only the first notes of each chapter. */
export function noteGroups(project: Project, notes: Map<string, Noted>, window: number): NoteGroups {
  const max = groupChars(window)
  const byChapter = new Map<Id, Noted[]>()
  for (const n of notes.values()) if (n.kind !== 'card') byChapter.set(n.chapterId, [...(byChapter.get(n.chapterId) ?? []), n])
  const block = (id: Id, list: Noted[]) => [`${chapterLabel(project, id)}:`, ...list.map((n) => `${n.id} (${n.kind}) ${n.note}`)].join('\n')
  // Whole chapters don't fill a group to the brim: leave some slack.
  const share = Math.floor((GROUPS_MAX * max * 0.8) / Math.max(1, byChapter.size))
  const needed = [...byChapter].reduce((sum, [c, l]) => sum + block(c, l).length, 0) > GROUPS_MAX * max * 0.8
  let trimmed = false
  const blocks = [...byChapter].map(([id, list]) => {
    const kept = [...list]
    while (needed && kept.length > 1 && block(id, kept).length > share) {
      const event = kept.findLastIndex((n) => n.kind === 'event')
      kept.splice(event >= 0 ? event : kept.length - 1, 1)
      trimmed = true
    }
    return block(id, kept)
  })
  const groups: string[] = []
  for (const b of blocks) {
    const last = groups.at(-1)
    if (last !== undefined && last.length + b.length + 2 <= max) groups[groups.length - 1] = `${last}\n\n${b}`
    else groups.push(b)
  }
  return { groups, trimmed }
}

/** Every group beside every other, so any two chapters are compared at least once. */
export function groupPairs(groups: string[]): string[] {
  if (groups.length < 2) return groups
  return groups.flatMap((a, i) => groups.slice(i + 1).map((b) => `${a}\n\n${b}`))
}

/** Ask what in these notes doesn't fit together. */
export function compareMessages(title: string, notes: string): ChatMessage[] {
  const system = [
    'You check the continuity of a novel for its author. You get notes taken while reading it, in reading order, each with an id. Find what a careful reader would stumble over:',
    '- "contradiction": notes that cannot both be true',
    '- "hole": something happens that the notes show could not, or someone does or knows what they could not',
    "These are notes, not the whole text: something merely not mentioned is not a problem. Neither is a change the story shows happening, a lie, an opinion, or a question left open.",
    'Reply with only a JSON array and no other text, [] if nothing is wrong. Each item:',
    '{"kind": "contradiction", "ids": ["3a", "9c"], "note": "one or two sentences to the author: what does not fit"}',
    'At most 5, only ones you are sure of. Do not put ids in the note. Write it in the language of the notes.',
  ].join('\n')
  return [
    { role: 'system', content: system },
    { role: 'user', content: `“${title}”\n\n${notes}` },
  ]
}

const idIn = (v: unknown) => /\d+[a-z]/i.exec(words(v))?.[0].toLowerCase() ?? ''
const place = (n: Noted): FindingPlace => ({ chapterId: n.chapterId, quote: n.quote })
const newFinding = (kind: FindingKind, note: string, places: FindingPlace[], entryId?: Id): BookFinding => ({ id: crypto.randomUUID(), kind, note, places, ...(entryId && { entryId }) })

/** Read a comparison into finds, keeping only those that point at real notes. */
export function parseCompared(reply: string, notes: Map<string, Noted>): BookFinding[] {
  return objects(reply).flatMap((o) => {
    const found = [...new Set((Array.isArray(o.ids) ? o.ids : [o.ids]).map(idIn))].flatMap((id) => notes.get(id) ?? [])
    const kind = words(o.kind).toLowerCase() === 'hole' ? 'hole' : 'contradiction'
    const note = clip(words(o.note), 400)
    if (!note || found.length < (kind === 'hole' ? 1 : 2)) return []
    return [newFinding(kind, note, found.slice(0, PLACES_MAX).map(place))]
  })
}

/** Where the text goes against a card, as noted while reading. */
export function cardFindings(notes: Map<string, Noted>): BookFinding[] {
  return [...notes.values()].flatMap((n) => (n.kind === 'card' ? [newFinding('card', n.note, [place(n)], n.entryId)] : []))
}

/**
 * The questions to follow through the book: those raised before its last
 * stretch (the last chapter, or tenth of them), as what's raised there is
 * still being told, or left open on purpose. When they won't fit, each
 * chapter's first ones.
 */
export function openQuestions(project: Project, notes: Map<string, Noted>, window: number): Noted[] {
  const written = [...new Set([...notes.values()].map((n) => n.chapterId))]
  const last = new Set(written.slice(-Math.max(1, Math.round(written.length / 10))))
  const all = [...notes.values()].filter((n) => n.kind === 'open' && !last.has(n.chapterId))
  const max = groupChars(window)
  for (let each = 6; each > 0; each--) {
    const seen = new Map<Id, number>()
    const some = all.filter((n) => {
      seen.set(n.chapterId, (seen.get(n.chapterId) ?? 0) + 1)
      return seen.get(n.chapterId)! <= each
    })
    if (questionList(project, some).length <= max || each === 1) return cutToFit(project, some, max)
  }
  return []
}

const questionList = (project: Project, open: Noted[]) => open.map((n) => `${n.id} (chapter ${project.chapterOrder.indexOf(n.chapterId) + 1}) ${n.note}`).join('\n')

/** As many as fit, taken evenly across the book. */
function cutToFit(project: Project, open: Noted[], max: number): Noted[] {
  const size = questionList(project, open).length
  if (size <= max) return open
  const keep = Math.floor((open.length * max) / size)
  return open.filter((_, i) => Math.floor((i * keep) / open.length) !== Math.floor(((i - 1) * keep) / open.length))
}

/** Ask which open questions a group of chapters takes up. */
export function answeredMessages(project: Project, open: Noted[], group: string): ChatMessage[] {
  const system = [
    'You follow the threads of a novel for its author. You get questions the story has raised, each with an id, then notes on some of its chapters.',
    'Which of the questions do those chapters answer, settle, or carry further (after the chapter that raised them)?',
    'Reply with only a JSON array of the ids, such as ["2b", "5a"], or [] if none.',
  ].join('\n')
  return [
    { role: 'system', content: system },
    { role: 'user', content: `The questions:\n${questionList(project, open)}\n\nThe chapters:\n${group}` },
  ]
}

/** The ids in a reply that names some of the open questions. */
export function parseAnswered(reply: string): Set<string> {
  return new Set(listIn(reply).map((v) => idIn(v && typeof v === 'object' ? (v as { id?: unknown }).id : v)))
}

/** Ask which of the questions never taken up a reader would miss. */
export function droppedMessages(project: Project, open: Noted[]): ChatMessage[] {
  const threads = Object.values(project.threads ?? {}).map((t) => t.name.trim()).filter(Boolean)
  const system = [
    'You check the threads of a novel for its author. These are questions the story raises that no later chapter seems to take up, each with an id.',
    "Which would a reader feel had been forgotten? Leave out small ones nobody would miss, and ones that work better left open.",
    'Reply with only a JSON array and no other text, [] if none. Each item:',
    '{"id": "2b", "note": "one or two sentences to the author: what was raised and never taken up"}',
    'At most 6, the most noticeable first. Do not put ids in the note. Write it in the language of the questions.',
  ].join('\n')
  const user = [`“${project.title}”`, threads.length ? `The author's plot threads: ${clip(threads.join(', '), 600)}` : '', questionList(project, open)]
  return [
    { role: 'system', content: system },
    { role: 'user', content: user.filter(Boolean).join('\n\n') },
  ]
}

/** Read dropped threads into finds. */
export function parseDropped(reply: string, open: Noted[]): BookFinding[] {
  return objects(reply).flatMap((o) => {
    const from = open.find((n) => n.id === idIn(o.id))
    const note = clip(words(o.note), 400)
    return from && note ? [newFinding('thread', note, [place(from)])] : []
  })
}

/** The text around a place, or null when its words aren't there. */
function around(text: string, quote: string, reach: number): string | null {
  const at = quote ? text.indexOf(quote) : -1
  if (at < 0) return null
  const from = Math.max(0, at - reach)
  const to = Math.min(text.length, at + quote.length + reach)
  return `${from ? '…' : ''}${text.slice(from, to)}${to < text.length ? '…' : ''}`
}

/** Ask whether a find holds, with the passages themselves (and the card, as it stands there) to look at. */
export function checkMessages(project: Project, finding: BookFinding): ChatMessage[] {
  const entry = finding.entryId ? project.codex[finding.entryId] : undefined
  const system = [
    `Someone checking a novel says there is a ${finding.kind === 'card' ? "contradiction between the text and the author's notes" : finding.kind === 'hole' ? 'plot hole' : 'contradiction'}. Look at the passages and decide whether they are right.`,
    'They are right if a careful reader would stop and think the author forgot something: an age, a look, a room or an object that is one thing here and another there, and no passage says why.',
    "Don't invent an explanation for the author. That it could have changed, that there could be another one, or that someone could be mistaken only counts if a passage says so.",
    "They are wrong if both can be true as they stand (one only adds to the other, or says it in other words), if a passage shows the change, or if it's plainly a lie, a guess or a figure of speech.",
    'Reply with only this and no other text: {"why": "one short sentence", "real": true or false}',
  ].join('\n')
  const passages = finding.places.map((p) => {
    const text = around(chapterText(project, p.chapterId), p.quote, 450)
    return `${chapterLabel(project, p.chapterId)}:\n${text ? `"""${text}"""` : '(passage not at hand)'}`
  })
  const user = [`What they say: ${finding.note}`, entry ? `The author's note:\n${formatEntry(withAge(project, entryAt(entry, project, finding.places[0].chapterId), finding.places[0].chapterId), project.kinds)}` : '', ...passages]
  return [
    { role: 'system', content: system },
    { role: 'user', content: user.filter(Boolean).join('\n\n') },
  ]
}

/** Whether a check says the find holds. One that can't be read leaves it standing. */
export function holds(reply: string): boolean {
  try {
    const data = extractJson(reply)
    const o = (Array.isArray(data) ? data[0] : data) as { real?: unknown } | undefined
    return !/^(?:false|no)$/i.test(String(o?.real ?? true).trim())
  } catch {
    return true
  }
}

/** What makes two finds the same one: the words they rest on, whatever is said about them. */
export function findingKey(f: Pick<BookFinding, 'places' | 'entryId' | 'note'>): string {
  const at = f.places.map((p) => `${p.chapterId}|${p.quote || f.note}`).sort()
  return [...at, f.entryId ?? ''].join('\n')
}

/** Each find once, keeping what the writer decided about the same one before, and what they set aside even when it isn't found this time. */
export function mergeFindings(found: BookFinding[], before: BookFinding[] = []): BookFinding[] {
  const known = new Map(before.map((f) => [findingKey(f), f]))
  const out = new Map<string, BookFinding>()
  for (const f of found) {
    const key = findingKey(f)
    const status = known.get(key)?.status
    if (!out.has(key)) out.set(key, status ? { ...f, status } : f)
  }
  for (const [key, f] of known) if (f.status === 'dismissed' && !out.has(key)) out.set(key, f)
  return [...out.values()]
}

const ORDER: FindingKind[] = ['contradiction', 'card', 'hole', 'thread']

/** The finds still to look at, contradictions first, each kind in reading order. Ones whose chapters are gone are left out. */
export function openFindings(project: Project): BookFinding[] {
  const at = (f: BookFinding) => Math.min(...f.places.map((p) => project.chapterOrder.indexOf(p.chapterId)))
  return (project.bookRead?.findings ?? [])
    .filter((f) => f.status !== 'dismissed' && f.places.every((p) => project.chapters[p.chapterId]) && (!f.entryId || project.codex[f.entryId]))
    .sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || at(a) - at(b))
}

/** Whether a place's words are still in its chapter. */
export const stillThere = (project: Project, p: FindingPlace) => !p.quote || chapterText(project, p.chapterId).includes(p.quote)
