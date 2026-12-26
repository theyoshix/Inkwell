/**
 * Sentence rhythm: how long each sentence of a chapter is, and where several
 * in a row come out about the same length. It shows a pattern and never says
 * whether it's a good one: a run can be exactly what a scene wants.
 *
 * Worked out from the document alone; the strip (RhythmStrip.tsx) places the
 * bars beside the page.
 */
import type { Node as PMNode } from '@tiptap/pm/model'
import { SPEECH_VERBS } from '@/features/dialogue/dialogue'
import { SCENE_BREAK } from '@/features/editor/sceneBreak'
import { splitSentences, type Span } from '@/features/readAloud/sentences'

/** A stretch of sentences about the same length. */
export interface Run {
  /** How many sentences. */
  count: number
  /** Words in the shortest and the longest of them. */
  min: number
  max: number
}

/** One sentence: where it is in the document, its length, and the run it's part of, if any. */
export interface SentenceLength extends Span {
  words: number
  /** Start position of its paragraph in the document. */
  block: number
  run: Run | null
}

/** Sentences in a row before it counts as a run. */
export const RUN_MIN = 4

/** How far apart (words) lengths can be and still look the same: a fifth of the longest, at least one. */
export const sameLength = (min: number, max: number) => max - min <= Math.max(1, Math.round(max / 5))

const WORD_RE = /[\p{L}\p{N}][\p{L}\p{M}\p{N}'’-]*/gu
const wordsIn = (text: string) => text.match(WORD_RE)?.length ?? 0

/** A quote that closed on its own ending: “Why?” or “No!” */
const QUOTE_ENDED = /[.!?…]['"’”»]\s*$/

/** Does the text after a closed quote say who spoke ("she asked", "Mira said")? */
function isTag(text: string): boolean {
  if (/^\p{Ll}/u.test(text)) return true
  const start = /^[^,.;:!?…]*/.exec(text)![0].split(/\s+/).slice(0, 3)
  return start.some((word) => SPEECH_VERBS.has(word.toLowerCase()))
}

/** A paragraph's sentences and their lengths, as offsets into it. “Why?” she asked. is one sentence. */
export function sentenceLengths(text: string): (Span & { words: number })[] {
  const joined: Span[] = []
  for (const s of splitSentences(text)) {
    const last = joined.at(-1)
    const part = text.slice(s.from, s.to)
    if (last && ((QUOTE_ENDED.test(text.slice(last.from, last.to)) && isTag(part)) || wordsIn(part) === 0)) last.to = s.to
    else joined.push({ ...s })
  }
  return joined.flatMap((s) => {
    const part = text.slice(s.from, s.to)
    const words = wordsIn(part)
    if (!words) return []
    const from = s.from + part.length - part.trimStart().length
    return [{ from, to: from + part.trim().length, words }]
  })
}

/** Runs of about the same length, as [first, past the last] indexes. */
export function findRuns(lengths: readonly number[]): [number, number][] {
  const runs: [number, number][] = []
  let i = 0
  while (i < lengths.length) {
    let min = lengths[i]
    let max = lengths[i]
    let end = i + 1
    while (end < lengths.length && sameLength(Math.min(min, lengths[end]), Math.max(max, lengths[end]))) {
      min = Math.min(min, lengths[end])
      max = Math.max(max, lengths[end])
      end++
    }
    if (end - i >= RUN_MIN) {
      runs.push([i, end])
      i = end
    } else i++
  }
  return runs
}

/** Every sentence of a chapter's paragraphs. Runs carry across paragraphs, and stop at scene breaks and headings. */
export function chapterRhythm(doc: PMNode): SentenceLength[] {
  const out: SentenceLength[] = []
  let scene: SentenceLength[] = []
  const endScene = () => {
    for (const [from, end] of findRuns(scene.map((s) => s.words))) {
      const part = scene.slice(from, end)
      const lengths = part.map((s) => s.words)
      const run: Run = { count: part.length, min: Math.min(...lengths), max: Math.max(...lengths) }
      for (const s of part) s.run = run
    }
    out.push(...scene)
    scene = []
  }
  doc.descendants((node, pos) => {
    if (node.type.name === SCENE_BREAK || node.type.name === 'heading') endScene()
    if (!node.isTextblock) return true
    if (node.type.name !== 'paragraph') return false
    // Inline nodes (a line break, a note's marker) are one character, so offsets line up with positions.
    const text = node.textBetween(0, node.content.size, undefined, ' ')
    for (const s of sentenceLengths(text)) scene.push({ from: pos + 1 + s.from, to: pos + 1 + s.to, words: s.words, block: pos, run: null })
    return false
  })
  endScene()
  return out
}

/** What a bar says when pointed at. */
export function rhythmTip({ words, run }: Pick<SentenceLength, 'words' | 'run'>): string {
  const length = `${words.toLocaleString()} ${words === 1 ? 'word' : 'words'}`
  if (!run) return length
  return `${length}. ${run.count} sentences in a row ${run.min === run.max ? `of ${run.min}` : `between ${run.min} and ${run.max}`}`
}

/**
 * Place a paragraph's bars: each level with the line its sentence starts on
 * (`tops`), pushed down so they don't touch, or closer together when the
 * paragraph (which ends at `bottom`) hasn't the room.
 */
export function placeBars(tops: readonly number[], bottom: number, gap = 5): number[] {
  const placed: number[] = []
  for (const top of tops) placed.push(Math.max(top, (placed.at(-1) ?? -Infinity) + gap))
  if (placed.length < 2 || placed[placed.length - 1] <= bottom) return placed
  const step = Math.max(0, bottom - placed[0]) / (placed.length - 1)
  return placed.map((_, i) => placed[0] + i * step)
}
