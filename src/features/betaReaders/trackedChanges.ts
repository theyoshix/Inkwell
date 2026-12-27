/**
 * Tracked changes, from the pieces of a chapter's text: what's as it was
 * sent, what was put in and what was taken out. Pure.
 */
import type { EditorEditRun } from '@/domain/types'
import type { Spot } from './readReturned'

/** Who made a change, and when (ISO, or '' when the file doesn't say). */
export interface ChangeBy {
  author: string
  date: string
}

/** A piece of a chapter in the returned file: some text, or the end of a paragraph (`brk`). */
export interface Piece {
  /** `swap`: part of a word that changed, so it goes out with the old word and in with the new. */
  kind: 'same' | 'ins' | 'del' | 'swap'
  run: EditorEditRun
  brk?: boolean
  /** Whose change it is; missing for `same`. */
  by?: ChangeBy
}

/** One change in a chapter as it was sent: take out what's between two places and put `insert` there. */
export interface ReturnedEdit extends ChangeBy {
  /** The chapter it's in (an index into the file's chapters), or -1 for before the first. */
  chapter: number
  start: Spot
  end: Spot
  /** The words taken out, with a line break for each paragraph's end. */
  quote: string
  /** What's put in, a paragraph at a time: the first and last join what's around them. */
  insert: EditorEditRun[][]
}

const WORD = /[\p{L}\p{N}'’]/u
const startsInWord = (s: string) => WORD.test(s.slice(0, 1))
const endsInWord = (s: string) => WORD.test(s.slice(-1))

/**
 * Word marks "colour" → "color" as a "u" taken out. Whole words read better
 * and are easier to find again, so what's left of a changed word joins the change.
 */
function wholeWords(pieces: Piece[]): Piece[] {
  const out = pieces.flatMap((p) => (p.kind === 'same' && !p.brk ? (p.run.text.match(/[\p{L}\p{N}'’]+|[^\p{L}\p{N}'’]+/gu) ?? []).map((text): Piece => ({ kind: 'same', run: { ...p.run, text } })) : [p]))
  const join = (i: number, beside: Piece | undefined, touches: boolean) => {
    if (out[i].kind === 'same' && !out[i].brk && beside && beside.kind !== 'same' && !beside.brk && touches) out[i] = { ...out[i], kind: 'swap', by: beside.by }
  }
  for (let i = 1; i < out.length; i++) join(i, out[i - 1], startsInWord(out[i].run.text) && endsInWord(out[i - 1].run.text))
  for (let i = out.length - 2; i >= 0; i--) join(i, out[i + 1], endsInWord(out[i].run.text) && startsInWord(out[i + 1].run.text))
  return out
}

const sameLook = (a: EditorEditRun, b: EditorEditRun) => !a.bold === !b.bold && !a.italic === !b.italic && !a.underline === !b.underline && !a.strike === !b.strike

/** The words of what's put in, with a line break between paragraphs. */
export const insertText = (insert: EditorEditRun[][]) => insert.map((line) => line.map((r) => r.text).join('')).join('\n')

/** A chapter's changes, in order. Changes by one person that touch are one change. `paragraphs` is the chapter as it was sent. */
export function changesIn(pieces: Piece[], chapter: number, paragraphs: string[]): ReturnedEdit[] {
  const edits: ReturnedEdit[] = []
  let at: Spot = { para: 0, offset: 0 }
  let open: ReturnedEdit | null = null

  const close = () => {
    const edit = open
    open = null
    if (!edit) return
    // A paragraph's end taken out at the chapter's own end: there's nothing after it to join.
    if (edit.end.para >= paragraphs.length) {
      edit.end = { para: paragraphs.length - 1, offset: paragraphs.at(-1)?.length ?? 0 }
      edit.quote = edit.quote.replace(/\n$/, '')
    }
    if (edit.quote !== insertText(edit.insert)) edits.push(edit)
  }
  const change = (by: ChangeBy, swap = false): ReturnedEdit => {
    if (open && open.author !== by.author && !swap) close()
    return (open ??= { ...by, chapter, start: at, end: at, quote: '', insert: [[]] })
  }

  for (const { kind, run, brk, by } of wholeWords(pieces)) {
    if (kind === 'same') close()
    const edit = kind === 'same' ? null : change(by!, kind === 'swap')
    if (kind !== 'ins') {
      at = brk ? { para: at.para + 1, offset: 0 } : { para: at.para, offset: at.offset + run.text.length }
      if (edit) {
        edit.end = at
        edit.quote += brk ? '\n' : run.text
      }
    }
    if (edit && kind !== 'del') {
      if (brk) edit.insert.push([])
      else {
        const line = edit.insert.at(-1)!
        const last = line.at(-1)
        if (last && sameLook(last, run)) line[line.length - 1] = { ...last, text: last.text + run.text }
        else if (run.text) line.push(run)
      }
    }
  }
  close()
  return edits
}
