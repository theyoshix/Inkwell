/**
 * Markdown and plain-text exporters. Both are synchronous and dependency-free.
 *
 * Notes: Markdown uses footnotes (`[^2-1]`, chapter 2's first note), defined
 * after their chapter, or under "Notes" at the end for `book`; Markdown
 * renderers number them for themselves. Plain text marks them "[1]" and lists
 * them after the chapter, or at the end for `book`.
 *
 * A part is a heading over its chapters: `# Part One` in Markdown, capitals
 * with more room above in plain text.
 */
import { inlineText, leftOutPictures, type Block, type ExportFile, type Inline, type Manuscript } from '../manuscript'

const SCENE_BREAK = '* * *'

/** A warning, if there were pictures. */
function noPictures(m: Manuscript): Pick<ExportFile, 'warnings'> {
  const warnings = leftOutPictures(m, 'a text file can’t hold pictures.')
  return warnings.length ? { warnings } : {}
}

/** Escape characters that would otherwise turn prose into Markdown syntax. */
function escapeMarkdown(text: string): string {
  return text
    .replace(/([\\`*_[\]<>|])/g, '\\$1')
    .replace(/^(\s*)(#{1,6}\s|[-+]\s|\d+\.\s|>)/gm, (_m, space: string, mark: string) => `${space}\\${mark}`)
}

/** A note's marker in Markdown, from its number in the chapter. */
type NoteRef = (n: number) => string

function markdownInlines(inlines: Inline[], ref: NoteRef): string {
  return inlines
    .map((i) => {
      if (i.kind === 'break') return '  \n'
      if (i.kind === 'note') return ref(i.n)
      if (i.code) return `\`${i.text.replace(/`/g, '\\`')}\``
      // Keep surrounding spaces outside the markers: "**bold **" isn't valid Markdown.
      const [, lead, core, trail] = /^(\s*)([\s\S]*?)(\s*)$/.exec(i.text)!
      if (!core) return i.text
      let t = escapeMarkdown(core)
      if (i.strike) t = `~~${t}~~`
      if (i.italic) t = `*${t}*`
      if (i.bold) t = `**${t}**`
      return lead + t + trail
    })
    .join('')
}

function markdownBlocks(blocks: Block[], ref: NoteRef, indent = ''): string[] {
  const out: string[] = []
  for (const b of blocks) {
    switch (b.kind) {
      case 'paragraph':
        out.push(indent + markdownInlines(b.inlines, ref))
        break
      case 'heading':
        // The book title is #, chapter titles ##; editor headings (level 2+) sit below them.
        out.push(`${indent}${'#'.repeat(Math.min(6, b.level + 1))} ${markdownInlines(b.inlines, ref)}`)
        break
      case 'quote':
        out.push(markdownBlocks(b.blocks, ref).map((l) => `${indent}> ${l}`.trimEnd()).join('\n>\n'))
        break
      case 'list':
        out.push(
          b.items
            .map((item, n) => {
              const marker = b.ordered ? `${n + 1}. ` : '- '
              const [first = '', ...rest] = markdownBlocks(item, ref, indent + ' '.repeat(marker.length))
              return `${indent}${marker}${first.trimStart()}${rest.length ? '\n\n' + rest.join('\n\n') : ''}`
            })
            .join('\n'),
        )
        break
      case 'code':
        out.push(`${indent}\`\`\`\n${b.text}\n${indent}\`\`\``)
        break
      case 'sceneBreak':
        // "* * *" is also Markdown for a horizontal rule, which is how a scene break should render.
        out.push(`${indent}${SCENE_BREAK}`)
        break
      case 'picture':
      case 'pageBreak':
        // Neither has a place in a file of plain text.
        break
    }
  }
  return out
}

/** Markdown: `# Chapter` headings, emphasis kept, `* * *` scene breaks, footnotes. */
export function toMarkdown(m: Manuscript): ExportFile {
  const parts = [`# ${escapeMarkdown(m.title)}`]
  if (m.author) parts.push(`*by ${escapeMarkdown(m.author)}*`)
  const label = (c: number, n: number) => `[^${c + 1}-${n}]`
  const definitions = (c: number) => m.chapters[c].notes.map((text, i) => `${label(c, i + 1)}: ${escapeMarkdown(text)}`).join('\n')
  m.chapters.forEach((ch, c) => {
    if (m.includeTitles && ch.startsPart) parts.push(`# ${escapeMarkdown(ch.startsPart)}`)
    if (m.includeTitles || ch.backMatter) parts.push(`## ${escapeMarkdown(ch.title)}`)
    else parts.push(SCENE_BREAK)
    parts.push(...markdownBlocks(ch.blocks, (n) => label(c, n)))
    if (ch.notes.length && m.notes !== 'book') parts.push(definitions(c))
  })
  if (m.notes === 'book' && m.chapters.some((ch) => ch.notes.length)) {
    parts.push('## Notes')
    m.chapters.forEach((ch, c) => {
      if (!ch.notes.length) return
      parts.push(`### ${escapeMarkdown(ch.title)}`, definitions(c))
    })
  }
  return { fileName: `${m.title}.md`, mime: 'text/markdown', data: parts.join('\n\n') + '\n', ...noPictures(m) }
}

function textBlocks(blocks: Block[], indent = ''): string[] {
  const out: string[] = []
  for (const b of blocks) {
    if (b.kind === 'paragraph' || b.kind === 'heading') out.push(indent + inlineText(b.inlines))
    else if (b.kind === 'quote') out.push(...textBlocks(b.blocks, indent + '    '))
    else if (b.kind === 'list') {
      b.items.forEach((item, n) => {
        const [first = '', ...rest] = textBlocks(item, indent + '   ')
        out.push(`${indent}${b.ordered ? `${n + 1}.` : '-'} ${first.trimStart()}`, ...rest)
      })
    } else if (b.kind === 'code') out.push(b.text)
    else if (b.kind === 'sceneBreak') out.push(`${indent}${SCENE_BREAK}`)
  }
  return out
}

/** Plain text: titles in capitals, blank lines between paragraphs, notes as "[1]". */
export function toPlainText(m: Manuscript): ExportFile {
  const parts = [m.title.toUpperCase()]
  if (m.author) parts.push(`by ${m.author}`)
  const list = (notes: string[]) => notes.map((text, i) => `[${i + 1}] ${text}`).join('\n')
  for (const ch of m.chapters) {
    if (m.includeTitles && ch.startsPart) parts.push(`\n\n${ch.startsPart.toUpperCase()}`)
    parts.push(m.includeTitles || ch.backMatter ? `\n${ch.title.toUpperCase()}` : `\n${SCENE_BREAK}`)
    parts.push(...textBlocks(ch.blocks))
    if (ch.notes.length && m.notes !== 'book') parts.push('Notes', list(ch.notes))
  }
  if (m.notes === 'book' && m.chapters.some((ch) => ch.notes.length)) {
    parts.push('\nNOTES')
    for (const ch of m.chapters) if (ch.notes.length) parts.push(ch.title, list(ch.notes))
  }
  return { fileName: `${m.title}.txt`, mime: 'text/plain', data: parts.join('\n\n') + '\n', ...noPictures(m) }
}
