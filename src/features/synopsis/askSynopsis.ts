/**
 * What the companion is asked for a synopsis: a missing chapter synopsis or
 * scene summary (from its prose, read in parts when it's longer than the
 * model can take in), and a gathered text brought to its length. Both only
 * make a suggestion; the writer keeps it or doesn't.
 */
import type { HouseStyle, SynopsisKind } from '@/domain/types'
import { chapterBudget, replyReserve } from '@/features/ai/context/window'
import type { ChatMessage } from '@/features/ai/providers'
import { styleRules } from '@/features/style/houseStyle'
import { countWords } from '@/lib/text/words'
import { synopsisForm, type Gap } from './synopsis'

/** Split text on line ends into pieces of at most `max` characters (a longer line is cut). */
export function inPieces(text: string, max: number, joiner = '\n'): string[] {
  const out: string[] = []
  let open = ''
  const lines = text.split(joiner).flatMap((line) => {
    const cut: string[] = []
    for (let i = 0; i < line.length || i === 0; i += max) cut.push(line.slice(i, i + max))
    return cut
  })
  for (const line of lines) {
    if (open && open.length + joiner.length + line.length > max) {
      out.push(open)
      open = line
    } else open = open ? open + joiner + line : line
  }
  if (open.trim()) out.push(open)
  return out
}

/** A gap's prose in pieces the model can take one at a time. */
export const gapPieces = (gap: Pick<Gap, 'text'>, window: number) => inPieces(gap.text, chapterBudget(window))

/** Ask for one gap's text from a piece of its prose, carrying on from what the pieces before came to. */
export function draftMessages(gap: Pick<Gap, 'label' | 'sceneKey' | 'pov'>, piece: string, part: { n: number; of: number; soFar: string }, style?: HouseStyle): ChatMessage[] {
  const scene = gap.sceneKey !== undefined
  const system = [
    scene
      ? "You write one-line summaries of a novel's scenes for its author: one sentence, under 30 words, saying what happens and what changes."
      : "You write synopses of a novel's chapters for its author: two to four sentences saying what happens, what changes and why it matters. Include how it ends.",
    'Third person, present tense, plain. Name the characters. Only what is in the text: never guess at what it leaves open, and never praise it.',
    ...styleRules(style),
    "Write in the language the text is in. Reply with only the summary, without a title or a note.",
  ].join('\n')
  const user = [
    `${scene ? 'Scene' : 'Chapter'}: ${gap.label}`,
    gap.pov ? `Seen through the eyes of: ${gap.pov}` : '',
    part.of > 1 ? `This is part ${part.n} of ${part.of}.` : '',
    part.soFar ? `The summary of the parts before it:\n${part.soFar}\n\nReply with one summary, the same length, that covers those parts and this one.` : '',
    `"""${piece}"""`,
  ]
    .filter(Boolean)
    .join('\n\n')
  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ]
}

const FORM_RULES: Record<SynopsisKind, string[]> = {
  page: [
    'This is a one-page synopsis for an agent or publisher: the whole story in order, the ending included.',
    'Keep the main character, what they want, what stands in the way, the turning points and how it ends. Leave out side plots and names that can go.',
  ],
  long: ['This is a longer synopsis: the whole story in order, the ending included. Keep every turning point, and why each thing leads to the next.'],
  blurb: [
    'This is a blurb for the back of the book. Say who it is about, what they want, what stands in the way and what they could lose, in a voice that suits the story.',
    'Never give away the ending or a late twist, and never say how good the book is.',
  ],
}

/** The text in pieces short enough for their rewrites to fit in the model's replies, whole paragraphs together. */
export const tightenPieces = (text: string, window: number) => inPieces(text, replyReserve(window) * 4, '\n\n')

/** How many words to ask a piece for: its share of the length, never more than it has (a blurb may grow to its length). */
export function pieceGoal(kind: SynopsisKind, piece: string, whole: string): number {
  const all = Math.max(1, countWords(whole))
  const goal = kind === 'blurb' ? synopsisForm(kind).words : Math.min(synopsisForm(kind).words, all)
  return Math.max(20, Math.round((goal * countWords(piece)) / all / 10) * 10)
}

/** Ask for a piece of the text, tightened. */
export function tightenMessages(kind: SynopsisKind, title: string, piece: string, goal: number, part: { n: number; of: number }, style?: HouseStyle): ChatMessage[] {
  const system = [
    "You help a novelist tighten the text about their book. It was put together from chapter summaries, so it may repeat itself and jump. Make it read as one piece.",
    ...FORM_RULES[kind],
    'Third person, present tense. Use only what the text says: never add events, names or reasons.',
    `At most about ${goal} words, in plain paragraphs without headings.`,
    ...styleRules(style),
    'Write in the language the text is in. Reply with only the text.',
  ].join('\n')
  const user = [`The book: ${title.trim() || 'untitled'}`, part.of > 1 ? `This is part ${part.n} of ${part.of} of the text. Don't open or close it as if it were the whole.` : '', `"""${piece}"""`].filter(Boolean).join('\n\n')
  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ]
}

/** A reply as plain text: without its thinking, a label ("Synopsis:"), or quotes round the whole. */
export function cleanReply(reply: string): string {
  let text = reply
    .replace(/<think>[\s\S]*?(<\/think>|$)/gi, '')
    .replace(/^\s*```\w*\n?|```\s*$/g, '')
    .trim()
  text = text.replace(/^[#*\s]*(?:synopsis|summary|blurb)[*\s]*(?::[*\s]*|\n\s*)/i, '').trim()
  const wrapped = /^("""|["“])([\s\S]*?)("""|["”])$/.exec(text)
  if (wrapped && !/["“”]/.test(wrapped[2])) text = wrapped[2].trim()
  return text.replace(/\r/g, '').replace(/\n{3,}/g, '\n\n')
}
