import { describe, expect, it } from 'vitest'
import { decodeRtf, rtfParagraphs } from './rtf'

/** What Scrivener 3 (Cocoa RTF) writes for a short scene. (`\u${8212}` because a four-digit `\u` is read as a JS escape when tests are built.) */
const cocoa = String.raw`{\rtf1\ansi\ansicpg1252\cocoartf2639
\cocoatextscaling0\cocoaplatform0{\fonttbl\f0\fnil\fcharset0 Palatino-Roman;\f1\fnil\fcharset0 Palatino-Italic;}
{\colortbl;\red255\green255\blue255;}
{\*\expandedcolortbl;;}
\pard\tx360\fi360\sl264\slmult1\pardirnatural\partightenfactor0

\f0\fs26 \cf0 Mira crossed the bridge at dusk. She was {\f1\i not} afraid.\
\
\pard\tx360\fi360\qc *\
\pard\tx360\fi360 \'93Who goes?\'94 \uc0\u${8212}  a voice, then \b silence\b0 .}`

const plain = (rtf: string) => rtfParagraphs(rtf).map((p) => p.map((r) => r.text).join(''))

describe('rtfParagraphs', () => {
  it('reads Scrivener’s paragraphs, skipping the font and colour tables', () => {
    expect(plain(cocoa)).toEqual(['Mira crossed the bridge at dusk. She was not afraid.', '*', '“Who goes?” — a voice, then silence.'])
  })

  it('keeps italics and bold as runs', () => {
    const [first, , last] = rtfParagraphs(cocoa)
    expect(first).toEqual([{ text: 'Mira crossed the bridge at dusk. She was ' }, { text: 'not', italic: true }, { text: ' afraid.' }])
    expect(last).toContainEqual({ text: 'silence', bold: true })
  })

  it('ends paragraphs at \\par, and drops blank ones', () => {
    expect(plain(String.raw`{\rtf1 One.\par\par Two.\par}`)).toEqual(['One.', 'Two.'])
  })

  it('decodes \\u with the characters after it skipped, and \\uc', () => {
    expect(plain(String.raw`{\rtf1 caf\u233?\par na\uc2\u239\'3f\'3fve\par}`)).toEqual(['café', 'naïve'])
    // A surrogate pair, as Word writes an emoji.
    expect(plain(String.raw`{\rtf1 \u-10179?\u-8694?}`)).toEqual(['😊'])
  })

  it('decodes Windows-1252 bytes and the named characters', () => {
    expect(plain(String.raw`{\rtf1 \'e9t\'e9 \'85 \endash\~\emdash \lquote x\rquote  \ldblquote y\rdblquote}`)).toEqual(['été … – —‘x’ “y”'])
  })

  it('keeps a link’s words but not where it points, and skips pictures and footnotes', () => {
    const rtf = String.raw`{\rtf1 See {\field{\*\fldinst{HYPERLINK "https://example.com"}}{\fldrslt the map}} here{\pict\pngblip 89504e47}{\footnote A note.}.\par}`
    expect(plain(rtf)).toEqual(['See the map here.'])
  })

  it('reads escaped braces and backslashes as themselves', () => {
    expect(plain(String.raw`{\rtf1 a \{b\} c\\d}`)).toEqual(['a {b} c\\d'])
  })

  it('turns \\plain off the styling', () => {
    expect(rtfParagraphs(String.raw`{\rtf1\b\i Both \plain none}`)[0]).toEqual([{ text: 'Both ', bold: true, italic: true }, { text: 'none' }])
  })
})

describe('decodeRtf', () => {
  it('reads bytes as Windows-1252', () => {
    expect(decodeRtf(new Uint8Array([0x61, 0x93, 0xe9, 0x94]))).toBe('a“é”')
  })

  it('reads UTF-8 written straight into the file', () => {
    expect(decodeRtf(new TextEncoder().encode('gate’s café'))).toBe('gate’s café')
  })
})
