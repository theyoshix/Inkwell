import type { JSONContent } from '@tiptap/react'
import { describe, expect, it } from 'vitest'
import { chapterToMarkdown, markdownToChapter, type ChapterFile } from './markdown'

const t = (text: string, ...marks: (string | { type: string; attrs: Record<string, unknown> })[]): JSONContent => ({
  type: 'text',
  text,
  ...(marks.length && { marks: marks.map((m) => (typeof m === 'string' ? { type: m } : m)) }),
})
const p = (...content: JSONContent[]): JSONContent => ({ type: 'paragraph', ...(content.length && { content }) })

/** A chapter using everything the files hold. */
const content: JSONContent = {
  type: 'doc',
  content: [
    p(t('Mira crossed the '), t('bridge', 'italic'), t(' at '), t('dusk', 'bold', 'italic'), t('. It was '), t('not', 'strike'), t(' '), t('safe', 'underline'), t('.')),
    p(t('She read the '), t('map', { type: 'link', attrs: { href: 'https://example.com/a map' } }), t(' twice'), { type: 'footnote', attrs: { id: 'n1', text: 'The map is wrong: see *ch. 9*.' } }, t('.')),
    p(t('First line'), { type: 'hardBreak' }, t('- second line')),
    p(t('1. Not a list, * not italic *, [not a link], `not code`, a \\ backslash, snake_case_name.')),
    { type: 'horizontalRule', attrs: { id: 'sc_a' } },
    { type: 'heading', attrs: { level: 2 }, content: [t('A letter')] },
    { type: 'blockquote', content: [p(t('Dear Mira,')), p(t('Come home.'))] },
    { type: 'bulletList', content: [{ type: 'listItem', content: [p(t('salt'))] }, { type: 'listItem', content: [p(t('rope')), { type: 'orderedList', content: [{ type: 'listItem', content: [p(t('long'))] }] }] }] },
    { type: 'codeBlock', content: [t('let x = *1*')] },
    { type: 'horizontalRule', attrs: { id: 'sc_b' } },
    p(t('The end'), { type: 'footnote', attrs: { id: 'n2', text: 'Or is it?' } }),
    p(),
  ],
}

const chapter: ChapterFile = { id: 'ch_1', title: 'The Glass Marsh', status: 'revising', synopsis: 'Mira: lost, then found.', content }

describe('a chapter as Markdown', () => {
  it('writes front matter, the title and the text', () => {
    const md = chapterToMarkdown(chapter)
    expect(md.startsWith('---\ninkwell: ch_1\nstatus: revising\nsynopsis: "Mira: lost, then found."\n---\n\n# The Glass Marsh\n\n')).toBe(true)
    expect(md).toContain('Mira crossed the *bridge* at ***dusk***. It was ~~not~~ <u>safe</u>.')
    expect(md).toContain('[map](https://example.com/a%20map) twice[^1].')
    expect(md).toContain('First line\\\n\\- second line')
    expect(md).toContain('1\\. Not a list, \\* not italic \\*, \\[not a link\\], \\`not code\\`, a \\\\ backslash, snake\\_case\\_name.')
    expect(md).toContain('\n\n* * *\n\n### A letter\n\n> Dear Mira,\n>\n> Come home.\n\n- salt\n- rope\n\n  1. long\n\n```\nlet x = *1*\n```')
    expect(md.endsWith('The end[^2]\n\n[^1]: The map is wrong: see \\*ch. 9\\*.\n[^2]: Or is it?\n')).toBe(true)
  })

  it('reads back as it was, scene breaks and notes keeping their ids', () => {
    const read = markdownToChapter(chapterToMarkdown(chapter), content)
    expect(read).toMatchObject({ id: 'ch_1', title: 'The Glass Marsh', status: 'revising', synopsis: 'Mira: lost, then found.' })
    // Everything but the editor's trailing empty paragraph.
    expect(read.content.content).toEqual(content.content!.slice(0, -1))
  })

  it('reads the same file written again the same', () => {
    const once = chapterToMarkdown(chapter)
    const again = chapterToMarkdown({ ...chapter, content: markdownToChapter(once, content).content })
    expect(again).toBe(once)
  })
})

describe('reading Markdown written elsewhere', () => {
  it('reads underscores, wrapped lines, Windows line endings and other scene breaks', () => {
    const read = markdownToChapter('# Title\r\n\r\nShe _ran_ and\r\nran.\r\n\r\n***\r\n\r\n__Bold__ end.\r\n')
    expect(read.title).toBe('Title')
    expect(read.content.content).toEqual([
      p(t('She '), t('ran', 'italic'), t(' and ran.')),
      { type: 'horizontalRule', attrs: { id: null } },
      p(t('Bold', 'bold'), t(' end.')),
    ])
  })

  it('leaves a lone star or an unclosed marker as text', () => {
    expect(markdownToChapter('2 * 3 is six, **not').content.content).toEqual([p(t('2 * 3 is six, **not'))])
  })

  it('gives new scene breaks no id (the editor gives them one), and reads a file with no front matter or title', () => {
    const read = markdownToChapter('One.\n\n---\n\nTwo.\n\n# \n')
    expect(read.id).toBeUndefined()
    expect(read.content.content?.[1]).toEqual({ type: 'horizontalRule', attrs: { id: null } })
  })

  it('reads an empty file as an empty chapter', () => {
    expect(markdownToChapter('').content).toEqual({ type: 'doc', content: [{ type: 'paragraph' }] })
  })
})
