/**
 * Reading the RTF Scrivener keeps each document's text in: paragraphs of
 * runs, with bold and italics. Pure, and only as much RTF as prose needs:
 * tables of fonts and colours, pictures, headers, footnotes and the like are
 * skipped; links keep their words; special characters (`\'e9`, `舒`,
 * `\emdash`, curly quotes) are decoded.
 */
import type { Run } from '../parseManuscript'

/** Groups whose words aren't prose (when they open with one of these words). */
const SKIPPED = new Set([
  'fonttbl',
  'colortbl',
  'stylesheet',
  'info',
  'pict',
  'header',
  'headerl',
  'headerr',
  'headerf',
  'footer',
  'footerl',
  'footerr',
  'footerf',
  'footnote',
  'annotation',
  'listtable',
  'listoverridetable',
  'listtext',
  'pntext',
  'xmlnstbl',
  'themedata',
  'colorschememapping',
  'latentstyles',
  'datastore',
  'rsidtbl',
  'generator',
  'expandedcolortbl',
  'NeXTGraphic',
  'object',
  'shp',
  'nonshppict',
  'fldinst',
])

/** Control words that stand for one character. */
const CHARACTERS: Record<string, string> = {
  emdash: '—',
  endash: '–',
  lquote: '‘',
  rquote: '’',
  ldblquote: '“',
  rdblquote: '”',
  bullet: '•',
  tab: ' ',
  emspace: ' ',
  enspace: ' ',
  qmspace: ' ',
}

/** Control words that end a paragraph. */
const BREAKS = new Set(['par', 'line', 'sect', 'page', 'row', 'cell'])

/** Windows-1252's characters at 0x80–0x9F (the rest of the byte range is Latin-1). */
const CP1252 = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ'

/** A byte from `\'hh`, as a character. */
const fromByte = (byte: number) => (byte >= 0x80 && byte <= 0x9f ? CP1252[byte - 0x80] : String.fromCharCode(byte))

interface State {
  bold: boolean
  italic: boolean
  /** Inside a group whose words aren't prose. */
  skip: boolean
  /** Characters to skip after a `\uN` (the `\ucN` in force). */
  uc: number
}

/**
 * The paragraphs of an RTF document, each a list of runs (neighbours with the
 * same styling joined). Blank paragraphs are left out; spaces at either end of
 * a paragraph are trimmed.
 */
export function rtfParagraphs(rtf: string): Run[][] {
  const paragraphs: Run[][] = []
  let runs: Run[] = []
  const stack: State[] = []
  let state: State = { bold: false, italic: false, skip: false, uc: 1 }
  /** The next token is the first in its group (where a destination is named). */
  let groupStart = false
  /** Characters still to skip after a `\uN`. */
  let pending = 0

  const emit = (text: string) => {
    if (state.skip || !text) return
    const last = runs.at(-1)
    if (last && !!last.bold === state.bold && !!last.italic === state.italic) last.text += text
    else runs.push({ text, ...(state.bold && { bold: true }), ...(state.italic && { italic: true }) })
  }
  const endParagraph = () => {
    if (state.skip) return
    const trimmed = trimRuns(runs)
    if (trimmed.length) paragraphs.push(trimmed)
    runs = []
  }
  /** A character of text, unless it's one of those a `\uN` said to skip. */
  const char = (text: string) => {
    if (pending > 0) {
      pending--
      return
    }
    emit(text)
  }

  let i = 0
  while (i < rtf.length) {
    const c = rtf[i]
    if (c === '{') {
      stack.push(state)
      state = { ...state }
      groupStart = true
      pending = 0
      i++
      continue
    }
    if (c === '}') {
      state = stack.pop() ?? state
      groupStart = false
      pending = 0
      i++
      continue
    }
    if (c === '\r' || c === '\n') {
      i++
      continue
    }
    if (c !== '\\') {
      groupStart = false
      char(c)
      i++
      continue
    }

    // A control symbol or word.
    const next = rtf[i + 1] ?? ''
    if (/[a-z]/i.test(next)) {
      const m = /^([a-z]+)(-?\d+)? ?/i.exec(rtf.slice(i + 1, i + 40))!
      const word = m[1]
      const param = m[2] === undefined ? null : Number(m[2])
      i += 1 + m[0].length
      const first = groupStart
      groupStart = false
      if (first && SKIPPED.has(word)) {
        state.skip = true
        continue
      }
      if (word === 'u' && param !== null) {
        char(String.fromCharCode(param < 0 ? param + 65536 : param))
        pending = state.uc
        continue
      }
      // Any other control word ends the characters a `\uN` stands in for.
      pending = 0
      if (word === 'uc' && param !== null) state.uc = Math.max(0, param)
      else if (word === 'b') state.bold = param !== 0
      else if (word === 'i') state.italic = param !== 0
      else if (word === 'plain') {
        state.bold = false
        state.italic = false
      } else if (BREAKS.has(word)) endParagraph()
      else if (CHARACTERS[word]) emit(CHARACTERS[word])
      continue
    }

    groupStart = false
    i += 2
    if (next === "'") {
      const byte = parseInt(rtf.slice(i, i + 2), 16)
      i += 2
      if (!Number.isNaN(byte)) char(fromByte(byte))
    } else if (next === '*') state.skip = true
    else if (next === '\\' || next === '{' || next === '}') char(next)
    else if (next === '~') char(' ')
    else if (next === '_') char('‑')
    else if (next === '\n' || next === '\r') endParagraph()
    // `\-` (optional hyphen) and anything else: nothing.
  }
  endParagraph()
  return paragraphs
}

/** Runs with the paragraph's outer spaces trimmed and empty runs dropped. */
function trimRuns(runs: Run[]): Run[] {
  const out = runs.map((r) => ({ ...r, text: r.text.replace(/\s+/g, (s) => (s.includes(' ') ? s : ' ')) }))
  if (out[0]) out[0].text = out[0].text.trimStart()
  if (out.length) out[out.length - 1].text = out[out.length - 1].text.trimEnd()
  return out.filter((r) => r.text)
}

/**
 * RTF bytes as text. RTF is ASCII with escapes, but some programs write
 * characters straight in: as UTF-8 when the bytes are valid UTF-8, else
 * byte by byte as Windows-1252.
 */
export function decodeRtf(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    // Not UTF-8: single bytes below.
  }
  const parts: string[] = []
  for (const b of bytes) parts.push(fromByte(b))
  return parts.join('')
}
