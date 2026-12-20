import { describe, expect, it } from 'vitest'
import { highlights, notesBlocks, offerLine, progressLine } from './updateTalk'

const her = { persona: true }
const plain = { persona: false }

describe('what the update notice says', () => {
  it('offers in the companion’s voice, or plainly', () => {
    expect(offerLine(her, '2.1.0')).toBe("Inkwell 2.1.0 just arrived! I'll save everything before it installs.")
    expect(offerLine(plain, '2.1.0')).toBe('Inkwell 2.1.0 is ready to install.')
  })

  it('says how far the download is, then that it installs', () => {
    expect(progressLine(her, null)).toBe('Fetching the new version…')
    expect(progressLine(her, 42)).toBe('Fetching the new version… 42%')
    expect(progressLine(her, 100)).toBe('Installing. See you in a moment!')
    expect(progressLine(plain, 42)).toBe('Downloading the update… 42%')
    expect(progressLine(plain, 100)).toBe('Installing… Inkwell will restart.')
  })

  it('picks the first bullet points as highlights, in plain words', () => {
    const notes = '## New\n- **Shigure**, a rainy skin\n- [Welcome tour](https://x) in Help\n* Faster export\n- Fixes'
    expect(highlights(notes)).toEqual({ lines: ['Shigure, a rainy skin', 'Welcome tour in Help', 'Faster export'], more: true })
    expect(highlights('- One\n- Two')).toEqual({ lines: ['One', 'Two'], more: false })
  })

  it('falls back to the first sentence, and to nothing', () => {
    expect(highlights('Rain skins arrive. Also fixes.')).toEqual({ lines: ['Rain skins arrive.'], more: true })
    expect(highlights('Just this')).toEqual({ lines: ['Just this'], more: false })
    expect(highlights('')).toEqual({ lines: [], more: false })
    expect(highlights(undefined)).toEqual({ lines: [], more: false })
  })
})

describe('release notes for the dialog', () => {
  it('splits Markdown into headings, lists and paragraphs, keeping bold', () => {
    expect(notesBlocks("## New\n- **Shigure**, rain\n- [Tour](x)\n\nFirst line\nsame paragraph.")).toEqual([
      { kind: 'heading', text: [{ text: 'New', bold: false }] },
      { kind: 'list', items: [[{ text: 'Shigure', bold: true }, { text: ', rain', bold: false }], [{ text: 'Tour', bold: false }]] },
      { kind: 'paragraph', text: [{ text: 'First line same paragraph.', bold: false }] },
    ])
  })
})
