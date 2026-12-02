import { strToU8, zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { parseManuscript } from './parseManuscript'

const text = (s: string, name = 'draft.txt') => parseManuscript(strToU8(s), name)
const titles = (m: ReturnType<typeof text>) => m.chapters.map((c) => c.title)

describe('plain text', () => {
  it('splits on chapter lines and keeps paragraphs', () => {
    const m = text('Chapter 1\n\nMira ran.\n\nShe hid.\n\nCHAPTER TWO: The Marsh\n\nVoss followed.')
    expect(titles(m)).toEqual(['Chapter 1', 'CHAPTER TWO: The Marsh'])
    expect(m.chapters[0].content.content).toHaveLength(2)
    expect(m.wordCount).toBe(6)
    expect(m.splitBy).toContain('Chapter 1')
  })

  it('keeps a file with no chapter lines as one chapter named after the file', () => {
    const m = text('One line.\nAnother line.', 'the_ember_lantern.txt')
    expect(titles(m)).toEqual(['The Ember Lantern'])
    // No blank lines: each line is a paragraph.
    expect(m.chapters[0].content.content).toHaveLength(2)
  })

  it('turns *** into a scene break, and keeps prologues', () => {
    const m = text('Prologue\n\nIt began.\n\n***\n\nIt went on.\n\nChapter 1\n\nThen.')
    expect(titles(m)).toEqual(['Prologue', 'Chapter 1'])
    expect(m.chapters[0].content.content?.[1]).toEqual({ type: 'horizontalRule' })
  })
})

describe('Markdown', () => {
  it('splits on the top heading level and keeps italics and bold', () => {
    const m = text('# The Lantern Road\n\nMira *ran* and **hid**.\n\n## A scene\n\nMore.\n\n# Ashfall\n\nVoss.', 'book.md')
    expect(titles(m)).toEqual(['The Lantern Road', 'Ashfall'])
    const para = m.chapters[0].content.content?.[0]
    expect(para?.content).toEqual([
      { type: 'text', text: 'Mira ' },
      { type: 'text', text: 'ran', marks: [{ type: 'italic' }] },
      { type: 'text', text: ' and ' },
      { type: 'text', text: 'hid', marks: [{ type: 'bold' }] },
      { type: 'text', text: '.' },
    ])
  })
})

describe('Word', () => {
  const docx = (paragraphs: string) =>
    zipSync({ 'word/document.xml': strToU8(`<?xml version="1.0"?><w:document><w:body>${paragraphs}</w:body></w:document>`) })
  const p = (text: string, style?: string, rPr = '') =>
    `<w:p>${style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : ''}<w:r>${rPr ? `<w:rPr>${rPr}</w:rPr>` : ''}<w:t xml:space="preserve">${text}</w:t></w:r></w:p>`

  it('splits on Heading 1, keeps italics, decodes entities', () => {
    const m = parseManuscript(docx(p('Title page junk') + p('The Road', 'Heading1') + p('Mira &amp; Voss') + p('quietly', undefined, '<w:i/>') + p('Ashfall', 'Heading1') + p('Ash.')), 'novel.docx')
    expect(titles(m)).toEqual(['Opening', 'The Road', 'Ashfall'])
    expect(m.splitBy).toBe('Heading 1 paragraphs')
    expect(m.chapters[1].content.content?.[0]).toEqual({ type: 'paragraph', content: [{ type: 'text', text: 'Mira & Voss' }] })
    expect(m.chapters[1].content.content?.[1]).toEqual({ type: 'paragraph', content: [{ type: 'text', text: 'quietly', marks: [{ type: 'italic' }] }] })
  })

  it('falls back to chapter lines when nothing is styled as a heading', () => {
    const m = parseManuscript(docx(p('Chapter 1') + p('Text.') + p('Chapter 2') + p('More.')), 'novel.docx')
    expect(titles(m)).toEqual(['Chapter 1', 'Chapter 2'])
  })

  it("says plainly when a file isn't a Word document", () => {
    expect(() => parseManuscript(strToU8('not a zip'), 'broken.docx')).toThrow(/isn't a Word document/)
  })
})

describe('unsupported files', () => {
  it('names what it can read', () => {
    expect(() => parseManuscript(strToU8('x'), 'book.pages')).toThrow(/\.docx.*\.md.*\.txt/)
  })
})
