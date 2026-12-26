/**
 * Dialogue by character: every spoken line in the book, and who says it, so
 * a writer can read one character's lines together and check their voice.
 *
 * A paragraph's quoted parts are one line ("Yes," she said. "Come on." is one
 * line, two parts). Quotes are “double” (or "straight"), «guillemets», or
 * ‘single’ (a ‘ opening a word, closed by a ’ after punctuation or before
 * the paragraph's end or more punctuation, so apostrophes stay apostrophes). A quote still open at the end of
 * a paragraph ends there.
 *
 * Who speaks, from the most certain to the least:
 * - `set`: the writer said so, a character or nobody (kept in `Project.dialogueSpeakers`).
 * - `tag`: a character named beside a speech verb ("Mira said", "asked Voss").
 * - `beat`: the one character named in the paragraph's narration.
 * - `guess`: the first of several characters named, or, with nobody named,
 *   the one before last in a back-and-forth between two.
 * - `none`: no idea.
 * A back-and-forth ends at a scene break, or after two paragraphs without dialogue.
 */
import type { Node as PMNode } from '@tiptap/pm/model'
import type { Id, Project } from '@/domain/types'
import { createNameMatcher, type NameMatch } from '@/features/ai/references'
import { SCENE_BREAK } from '@/features/editor/sceneBreak'
import { chapterDoc } from '@/features/search/searchProject'

/** How sure the speaker is (see the file comment). */
export type SpeakerSource = 'set' | 'tag' | 'beat' | 'guess' | 'none'

/** One paragraph's spoken words. */
export interface DialogueLine {
  /** Stable for the same words in the same chapter: what a writer's correction is kept under. */
  key: string
  chapterId: Id
  /** Document positions from the first quoted part's start to the last one's end. */
  from: number
  to: number
  /** The quoted parts, joined with " … ". */
  text: string
  words: number
  speaker: Id | null
  how: SpeakerSource
}

/** A quoted stretch of a paragraph: offsets of the words inside the marks. */
export interface QuotePart {
  from: number
  to: number
}

const LEAF = '￼'

/** Words that say someone spoke ("Mira said", "asked Voss"). */
export const SPEECH_VERBS = new Set(
  `said says say asked asks ask replied replies answered answers whispered whispers shouted shouts called calls cried cries muttered mutters murmured murmurs snapped snaps added adds told tells yelled yells hissed hisses breathed breathes laughed laughs sighed sighs began continued continues insisted insists demanded demands admitted admits agreed agrees offered offers warned warns repeated repeats growled growls snarled pleaded begged teased promised protested explained explains interrupted interrupts managed suggested suggests stammered croaked rasped grumbled grunted`.split(
    ' ',
  ),
)

const isLetter = (ch: string | undefined) => !!ch && /\p{L}/u.test(ch)

/**
 * Whether the ’ at `i` closes a single-quoted part rather than ending a word
 * ("the dogs’ bowls"): it follows punctuation, or nothing but more
 * punctuation or the paragraph's end comes after it.
 */
function closesSingle(text: string, i: number): boolean {
  if (text[i] !== '’' || isLetter(text[i + 1])) return false
  return /[.,!?…—–-]/u.test(text[i - 1] ?? '') || !/\s/u.test(text[i + 1] ?? '')
}

/** The quoted parts of a paragraph's text (see the file comment). */
export function quoteParts(text: string): QuotePart[] {
  const parts: QuotePart[] = []
  let open: { at: number; close: string } | null = null
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (open) {
      const closes =
        open.close === '"' ? ch === '"' : open.close === '’' ? closesSingle(text, i) : ch === open.close
      if (closes) {
        if (i > open.at) parts.push({ from: open.at, to: i })
        open = null
      }
      continue
    }
    if (ch === '“') open = { at: i + 1, close: '”' }
    else if (ch === '"') open = { at: i + 1, close: '"' }
    else if (ch === '«') open = { at: i + 1, close: '»' }
    else if (ch === '‘' && !isLetter(text[i - 1])) open = { at: i + 1, close: '’' }
  }
  if (open && open.at < text.length) parts.push({ from: open.at, to: text.length })
  // Keep parts with something said in them.
  return parts
    .map((p) => {
      const inner = text.slice(p.from, p.to)
      const lead = inner.length - inner.trimStart().length
      return { from: p.from + lead, to: p.from + inner.trimEnd().length }
    })
    .filter((p) => p.to > p.from && /[\p{L}\p{N}]/u.test(text.slice(p.from, p.to)))
}

/** A short, stable key for a line: its chapter and a hash of its words. */
export function lineKey(chapterId: Id, text: string): string {
  const s = text.toLowerCase().replace(/\s+/g, ' ').trim()
  let h = 5381
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0
  return `${chapterId}:${h.toString(36)}`
}

/** Who speaks in one paragraph, from its narration (the text outside the quotes). */
export function speakerFromNarration(narration: string, names: NameMatch[]): { speaker: Id | null; how: SpeakerSource } {
  const characters = names.filter((n) => n.target.kind === 'character')
  if (!characters.length) return { speaker: null, how: 'none' }
  for (const n of characters) {
    const after = narration.slice(n.to).match(/^[\s,]+(?:\p{L}+ly\s+)?(\p{L}+)(?:\s+(out|on))?/u)
    const before = narration.slice(0, n.from).match(/(\p{L}+)\s+$/u)
    const verb = (w?: string) => !!w && SPEECH_VERBS.has(w.toLowerCase())
    if (verb(after?.[1]) || verb(before?.[1])) return { speaker: n.target.id, how: 'tag' }
  }
  const distinct = new Set(characters.map((n) => n.target.id))
  if (distinct.size === 1) return { speaker: characters[0].target.id, how: 'beat' }
  // Several people named: the first, usually the one the beat is about ("Mira looked past Voss").
  return { speaker: characters[0].target.id, how: 'guess' }
}

/** Paragraphs without dialogue that end a back-and-forth. */
const QUIET_PARAGRAPHS = 2

/** Every spoken line in one chapter's document, with its speaker. */
export function chapterLines(doc: PMNode, chapterId: Id, match: (text: string) => NameMatch[], overrides: Record<string, Id> = {}): DialogueLine[] {
  const lines: DialogueLine[] = []
  // The speakers of the conversation going on, latest last.
  let talk: Id[] = []
  let quiet = 0
  doc.descendants((node, pos) => {
    if (node.type.name === SCENE_BREAK) {
      talk = []
      return false
    }
    if (!node.isTextblock) return true
    const text = node.textBetween(0, node.content.size, undefined, LEAF)
    const parts = quoteParts(text)
    if (!parts.length) {
      if (text.trim() && ++quiet >= QUIET_PARAGRAPHS) talk = []
      return false
    }
    quiet = 0
    // The narration keeps its offsets: the quoted parts become spaces.
    let narration = text
    for (const p of parts) narration = narration.slice(0, p.from) + ' '.repeat(p.to - p.from) + narration.slice(p.to)
    let { speaker, how } = speakerFromNarration(narration, match(narration))
    // Nobody named: in a back-and-forth between two, it's the one before last.
    if (!speaker && talk.length >= 2 && talk.at(-1) !== talk.at(-2)) {
      speaker = talk.at(-2)!
      how = 'guess'
    }
    const said = parts.map((p) => text.slice(p.from, p.to).replaceAll(LEAF, ' ')).join(' … ')
    const key = lineKey(chapterId, said)
    if (key in overrides) {
      speaker = overrides[key] || null
      how = 'set'
    }
    if (speaker) talk.push(speaker)
    else talk = []
    const start = pos + 1
    lines.push({
      key,
      chapterId,
      from: start + parts[0].from,
      to: start + parts.at(-1)!.to,
      text: said,
      words: said.match(/[\p{L}\p{N}'’-]+/gu)?.length ?? 0,
      speaker,
      how,
    })
    return false
  })
  return lines
}

/** Finds the book's characters in narration. */
function characterMatcher(project: Project) {
  const characters = Object.values(project.codex)
    .filter((e) => e.kind === 'character')
    .map((e) => ({ id: e.id, kind: e.kind, names: [e.name, ...e.aliases] }))
  return createNameMatcher(characters)
}

/**
 * Who says the words at a position of a chapter's document.
 * @returns null outside the quotes; a null speaker when nobody's known.
 */
export function speakerAt(project: Project, doc: PMNode, chapterId: Id, pos: number): { speaker: Id | null } | null {
  const $pos = doc.resolve(pos)
  if (!$pos.parent.isTextblock) return null
  const text = $pos.parent.textBetween(0, $pos.parent.content.size, undefined, LEAF)
  if (!quoteParts(text).some((p) => p.from <= $pos.parentOffset && $pos.parentOffset <= p.to)) return null
  const line = chapterLines(doc, chapterId, characterMatcher(project), project.dialogueSpeakers).find((l) => l.from <= pos && pos <= l.to)
  return { speaker: line?.speaker ?? null }
}

/** Every spoken line in the book, chapter by chapter. */
export function dialogueLines(project: Project): DialogueLine[] {
  const match = characterMatcher(project)
  const overrides = project.dialogueSpeakers ?? {}
  return project.chapterOrder.flatMap((id) => {
    const content = project.chapters[id]?.content
    const doc = content && chapterDoc(content)
    return doc ? chapterLines(doc, id, match, overrides) : []
  })
}

/** Lines grouped by speaker (null: nobody known), each group in book order. */
export function linesBySpeaker(lines: readonly DialogueLine[]): Map<Id | null, DialogueLine[]> {
  const out = new Map<Id | null, DialogueLine[]>()
  for (const l of lines) {
    const list = out.get(l.speaker)
    if (list) list.push(l)
    else out.set(l.speaker, [l])
  }
  return out
}

/** A character's voice in numbers. */
export interface VoiceStats {
  lines: number
  words: number
  /** Words per line, to one decimal. */
  perLine: number
  /** Share of lines that ask something (0 to 1). */
  questions: number
  /** Share of lines that exclaim. */
  exclamations: number
}

/** How one character talks, in numbers. */
export function voiceStats(lines: readonly DialogueLine[]): VoiceStats {
  const words = lines.reduce((n, l) => n + l.words, 0)
  const share = (re: RegExp) => (lines.length ? lines.filter((l) => re.test(l.text)).length / lines.length : 0)
  return {
    lines: lines.length,
    words,
    perLine: lines.length ? Math.round((words / lines.length) * 10) / 10 : 0,
    questions: share(/\?/),
    exclamations: share(/!/),
  }
}

/** The project with a line's speaker set by the writer (`null`: nobody), or back to the guess (`undefined`). */
export function setSpeaker(project: Project, key: string, speaker: Id | null | undefined): Project {
  const current = project.dialogueSpeakers ?? {}
  if (speaker === undefined) {
    if (!(key in current)) return project
    const { [key]: _gone, ...rest } = current
    if (Object.keys(rest).length) return { ...project, dialogueSpeakers: rest }
    const { dialogueSpeakers: _all, ...without } = project
    return without
  }
  const value = speaker ?? ''
  return current[key] === value ? project : { ...project, dialogueSpeakers: { ...current, [key]: value } }
}
