/**
 * Markdown and plain-text exporters. Both are synchronous and dependency-free.
 */
import { inlineText, type Block, type ExportFile, type Inline, type Manuscript } from '../manuscript'

const SCENE_BREAK = '* * *'

/** Escape characters that would otherwise turn prose into Markdown syntax. */
function escapeMarkdown(text: string): string {
  return text
    .replace(/([\\`*_[\]<>|])/g, '\\$1')
    .replace(/^(\s*)(#{1,6}\s|[-+]\s|\d+\.\s|>)/gm, (_m, space: string, mark: string) => `${space}\\${mark}`)
}

function markdownInlines(inlines: Inline[]): string {
  return inlines
    .map((i) => {
      if (i.kind === 'break') return '  \n'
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

function markdownBlocks(blocks: Block[], indent = ''): string[] {
  const out: string[] = []
  for (const b of blocks) {
    switch (b.kind) {
      case 'paragraph':
        out.push(indent + markdownInlines(b.inlines))
        break
      case 'heading':
        // The book title is #, chapter titles ##; editor headings (level 2+) sit below them.
        out.push(`${indent}${'#'.repeat(Math.min(6, b.level + 1))} ${markdownInlines(b.inlines)}`)
        break
      case 'quote':
        out.push(markdownBlocks(b.blocks).map((l) => `${indent}> ${l}`.trimEnd()).join('\n>\n'))
        break
      case 'list':
        out.push(
          b.items
            .map((item, n) => {
              const marker = b.ordered ? `${n + 1}. ` : '- '
              const [first = '', ...rest] = markdownBlocks(item, indent + ' '.repeat(marker.length))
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
    }
  }
  return out
}

/** Markdown: `# Chapter` headings, emphasis kept, `* * *` scene breaks. */
export function toMarkdown(m: Manuscript): ExportFile {
  const parts = [`# ${escapeMarkdown(m.title)}`]
  if (m.author) parts.push(`*by ${escapeMarkdown(m.author)}*`)
  for (const ch of m.chapters) {
    if (m.includeTitles) parts.push(`## ${escapeMarkdown(ch.title)}`)
    else parts.push(SCENE_BREAK)
    parts.push(...markdownBlocks(ch.blocks))
  }
  return { fileName: `${m.title}.md`, mime: 'text/markdown', data: parts.join('\n\n') + '\n' }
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
    else out.push(`${indent}${SCENE_BREAK}`)
  }
  return out
}

/** Plain text: titles in capitals, blank lines between paragraphs. */
export function toPlainText(m: Manuscript): ExportFile {
  const parts = [m.title.toUpperCase()]
  if (m.author) parts.push(`by ${m.author}`)
  for (const ch of m.chapters) {
    parts.push(m.includeTitles ? `\n${ch.title.toUpperCase()}` : `\n${SCENE_BREAK}`)
    parts.push(...textBlocks(ch.blocks))
  }
  return { fileName: `${m.title}.txt`, mime: 'text/plain', data: parts.join('\n\n') + '\n' }
}
