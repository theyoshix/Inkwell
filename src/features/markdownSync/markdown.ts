/**
 * A chapter as a Markdown file, and back: the two halves of the Markdown
 * folder (markdownSync.ts). Pure, and made to round-trip: a chapter written
 * out and read back has the same text, styling and structure, its scene
 * breaks and notes keeping their ids (matched in order).
 *
 * The file: a little front matter (the chapter's id, status and synopsis),
 * `# Title`, then the text. Italics `*…*`, bold `**…**`, strike `~~…~~`,
 * underline `<u>…</u>`, code, links, headings (`##` and down), quotes, lists,
 * code blocks, scene breaks as `* * *`, line breaks as a `\` at the line's
 * end, notes as footnotes (`[^1]`, defined at the end), pictures as
 * `![description](id)`, new pages as `<!-- new page -->`. Comments aren't
 * written: Markdown has nowhere to keep them.
 */
import type { JSONContent } from '@tiptap/react'
import { PAGE_BREAK, PICTURE, readPicture } from '@/domain/pictures'
import type { ChapterStatus, Id } from '@/domain/types'

/** The scene break as written. */
const SCENE_BREAK = '* * *'

/** A new page as written: a comment, which Markdown apps don't show. */
const NEW_PAGE = '<!-- new page -->'

/** A chapter's parts that go in its file. */
export interface ChapterFile {
  id: Id
  title: string
  status: ChapterStatus
  synopsis: string
  content: JSONContent
}

/** What a file says, read back. Missing parts weren't in the file. */
export interface ReadChapter {
  /** The chapter id in the front matter. */
  id?: Id
  title?: string
  status?: ChapterStatus
  synopsis?: string
  content: JSONContent
}

// ── Writing ──────────────────────────────────────────────────────────────

/** Characters that would otherwise read as Markdown. */
function escapeText(text: string): string {
  return text.replace(/([\\`*_[\]<>~|])/g, '\\$1')
}

/** Escape what would start a block at the beginning of a line ("# ", "- ", "---", ">", "1. "). */
function escapeLineStart(line: string): string {
  return line.replace(/^(\s*)(#{1,6}(?=\s|$)|[-+](?=\s|-)|>)/, '$1\\$2').replace(/^(\s*\d+)([.)])(?=\s|$)/, '$1\\$2')
}

type Mark = { type: string; attrs?: Record<string, unknown> }

/** The order marks are opened in (outermost first), so a run reads back the same. */
const MARK_ORDER = ['link', 'bold', 'italic', 'strike', 'underline', 'code']

function inlineMarkdown(nodes: JSONContent[] = [], notes: string[]): string {
  let out = ''
  for (const node of nodes) {
    if (node.type === 'hardBreak') out += '\\\n'
    else if (node.type === 'footnote') out += `[^${notes.push(String(node.attrs?.text ?? ''))}]`
    else if (node.type === 'text' && node.text) {
      const marks = ((node.marks ?? []) as Mark[]).filter((m) => MARK_ORDER.includes(m.type)).sort((a, b) => MARK_ORDER.indexOf(a.type) - MARK_ORDER.indexOf(b.type))
      const code = marks.some((m) => m.type === 'code')
      // Spaces stay outside the markers: "**bold **" isn't bold in Markdown.
      const [, lead, core, trail] = /^(\s*)([\s\S]*?)(\s*)$/.exec(node.text)!
      if (!core) {
        out += node.text
        continue
      }
      let t = code ? `\`${core.replace(/`/g, '\\`')}\`` : escapeText(core)
      for (const m of [...marks].reverse()) {
        if (m.type === 'italic') t = `*${t}*`
        else if (m.type === 'bold') t = `**${t}**`
        else if (m.type === 'strike') t = `~~${t}~~`
        else if (m.type === 'underline') t = `<u>${t}</u>`
        else if (m.type === 'link') t = `[${t}](${String(m.attrs?.href ?? '').replace(/[()\s]/g, encodeURIComponent)})`
      }
      out += lead + t + trail
    }
  }
  return out
}

/** Lines of block nodes (blocks separated by a blank line). */
function blockLines(nodes: JSONContent[] = [], notes: string[]): string[] {
  const blocks: string[] = []
  for (const node of nodes) {
    switch (node.type) {
      case 'paragraph':
        // Every line: after a line break, a line could otherwise start a list or heading.
        blocks.push(inlineMarkdown(node.content, notes).split('\n').map(escapeLineStart).join('\n'))
        break
      case 'heading':
        blocks.push(`${'#'.repeat(Math.min(6, Number(node.attrs?.level ?? 1) + 1))} ${inlineMarkdown(node.content, notes).replace(/#$/, '\\#')}`)
        break
      case 'horizontalRule':
        blocks.push(SCENE_BREAK)
        break
      case PICTURE: {
        const { image, alt, name } = readPicture(node.attrs)
        blocks.push(`![${escapeText(alt || name).replace(/\s+/g, ' ')}](${image})`)
        break
      }
      case PAGE_BREAK:
        blocks.push(NEW_PAGE)
        break
      case 'blockquote':
        blocks.push(
          blockLines(node.content, notes)
            .join('\n\n')
            .split('\n')
            .map((l) => (l ? `> ${l}` : '>'))
            .join('\n'),
        )
        break
      case 'bulletList':
      case 'orderedList':
        blocks.push(
          (node.content ?? [])
            .map((item, n) => {
              const marker = node.type === 'orderedList' ? `${n + 1}. ` : '- '
              const pad = ' '.repeat(marker.length)
              const lines = blockLines(item.content, notes).join('\n\n').split('\n')
              return lines.map((l, i) => (i === 0 ? marker + l : l ? pad + l : '')).join('\n')
            })
            .join('\n'),
        )
        break
      case 'codeBlock':
        blocks.push(`\`\`\`\n${(node.content ?? []).map((t) => t.text ?? '').join('')}\n\`\`\``)
        break
      default: {
        const text = inlineMarkdown(node.content, notes)
        if (text) blocks.push(text)
      }
    }
  }
  return blocks
}

/** A value for the front matter: plain when it's safe, else quoted (as JSON, which YAML reads). */
const yamlValue = (value: string) => (/^[\w][\w .,'-]*$/.test(value) && !/^(?:true|false|null|yes|no|~)$/i.test(value) ? value : JSON.stringify(value))

/** A chapter as its Markdown file. */
export function chapterToMarkdown(chapter: ChapterFile): string {
  const notes: string[] = []
  // Empty paragraphs are left out: Markdown reads blank lines as nothing.
  const body = blockLines(chapter.content.content, notes).filter(Boolean)
  const front = ['---', `inkwell: ${chapter.id}`, `status: ${chapter.status}`, ...(chapter.synopsis.trim() ? [`synopsis: ${yamlValue(chapter.synopsis.trim())}`] : []), '---']
  const parts = [front.join('\n'), `# ${escapeText(chapter.title.trim() || 'Untitled chapter')}`, ...body]
  if (notes.length) parts.push(notes.map((text, i) => `[^${i + 1}]: ${escapeText(text).replace(/\n/g, '\n    ')}`).join('\n'))
  return `${parts.join('\n\n')}\n`
}

// ── Reading ──────────────────────────────────────────────────────────────

/** Ids to give back, in order: the chapter's scene breaks' and notes'. */
interface IdPool {
  breaks: (string | null)[]
  notes: (string | null)[]
  /** The pictures: the file only names them. */
  pictures: JSONContent[]
}

/** The ids of a chapter's scene breaks and notes, in reading order. */
function idsOf(content: JSONContent | undefined): IdPool {
  const pool: IdPool = { breaks: [], notes: [], pictures: [] }
  const walk = (node: JSONContent) => {
    if (node.type === 'horizontalRule') pool.breaks.push((node.attrs?.id as string | null) ?? null)
    if (node.type === 'footnote') pool.notes.push((node.attrs?.id as string | null) ?? null)
    if (node.type === PICTURE) pool.pictures.push(node)
    for (const child of node.content ?? []) walk(child)
  }
  if (content) walk(content)
  return pool
}

const sameMarks = (a: Mark[] = [], b: Mark[] = []) => JSON.stringify(a) === JSON.stringify(b)

/** Inline Markdown as text nodes, line breaks and notes. */
function parseInline(text: string, defs: Map<string, string>, pool: IdPool): JSONContent[] {
  const out: JSONContent[] = []
  const active: Mark[] = []
  const push = (t: string) => {
    if (!t) return
    const marks = active.length ? MARK_ORDER.flatMap((type) => active.filter((m) => m.type === type)).map((m) => ({ ...m })) : undefined
    const last = out.at(-1)
    if (last?.type === 'text' && sameMarks(last.marks as Mark[], marks)) last.text += t
    else out.push({ type: 'text', text: t, ...(marks && { marks }) })
  }
  /**
   * Open or close a style at a delimiter, as Markdown does: it opens before a
   * word (and only if it closes later in the paragraph), closes after one;
   * else it's just the characters.
   */
  const toggle = (type: string, delim: string, at: number): boolean => {
    const space = (ch: string | undefined) => ch === undefined || /\s/.test(ch)
    const open = active.findIndex((m) => m.type === type)
    if (open >= 0) {
      if (space(text[at - 1])) return false
      active.splice(open, 1)
      return true
    }
    if (space(text[at + delim.length])) return false
    for (let j = text.indexOf(delim, at + delim.length); j >= 0; j = text.indexOf(delim, j + 1)) {
      if (!space(text[j - 1])) {
        active.push({ type })
        return true
      }
    }
    return false
  }

  let i = 0
  let plain = ''
  const flush = () => {
    push(plain)
    plain = ''
  }
  while (i < text.length) {
    const c = text[i]
    const rest = text.slice(i)
    if (c === '\\' && (text[i + 1] === '\n' || i === text.length - 1)) {
      flush()
      out.push({ type: 'hardBreak' })
      i += 2
      continue
    }
    if (c === '\\' && /[!-/:-@[-`{-~]/.test(text[i + 1] ?? '')) {
      plain += text[i + 1]
      i += 2
      continue
    }
    if (c === '\n') {
      // A line break inside a paragraph is a space (an editor wrapping lines).
      plain += ' '
      i++
      continue
    }
    if (c === '`') {
      const end = text.indexOf('`', i + 1)
      if (end > i) {
        flush()
        active.push({ type: 'code' })
        push(text.slice(i + 1, end).replace(/\\`/g, '`'))
        active.pop()
        i = end + 1
        continue
      }
    }
    const note = /^\[\^([^\]\s]+)\]/.exec(rest)
    if (note && defs.has(note[1])) {
      flush()
      out.push({ type: 'footnote', attrs: { id: pool.notes.shift() ?? null, text: defs.get(note[1]) } })
      i += note[0].length
      continue
    }
    const link = /^\[((?:\\.|[^\]\\])*)\]\(([^)\s]*)\)/.exec(rest)
    if (link) {
      flush()
      let href = link[2]
      try {
        href = decodeURIComponent(href)
      } catch {
        // Keep it as written.
      }
      // The link's words, with the link and their own styling on top of what's open.
      for (const node of parseInline(link[1], defs, pool)) {
        if (node.type !== 'text') {
          out.push(node)
          continue
        }
        const outside = [...active]
        active.push({ type: 'link', attrs: { href } }, ...((node.marks as Mark[] | undefined) ?? []))
        push(node.text ?? '')
        active.splice(0, active.length, ...outside)
      }
      i += link[0].length
      continue
    }
    if (rest.startsWith('<u>') || rest.startsWith('</u>')) {
      flush()
      const closing = rest.startsWith('</u>')
      if (closing) {
        const at = active.findIndex((m) => m.type === 'underline')
        if (at >= 0) active.splice(at, 1)
      } else active.push({ type: 'underline' })
      i += closing ? 4 : 3
      continue
    }
    if (rest.startsWith('**') || rest.startsWith('__')) {
      flush()
      if (toggle('bold', rest.slice(0, 2), i)) {
        i += 2
        continue
      }
      plain += rest.slice(0, 2)
      i += 2
      continue
    }
    if (rest.startsWith('~~')) {
      flush()
      if (toggle('strike', '~~', i)) {
        i += 2
        continue
      }
      plain += '~~'
      i += 2
      continue
    }
    // `_` is italic only at a word's edge (snake_case stays as it is).
    const italicOpen = active.some((m) => m.type === 'italic')
    if (c === '*' || (c === '_' && !/\w/.test((italicOpen ? text[i + 1] : text[i - 1]) ?? ''))) {
      flush()
      if (toggle('italic', c, i)) {
        i++
        continue
      }
      plain += c
      i++
      continue
    }
    plain += c
    i++
  }
  flush()
  return out
}

/** A run of lines as block nodes. */
function parseBlocks(lines: string[], defs: Map<string, string>, pool: IdPool): JSONContent[] {
  const blocks: JSONContent[] = []
  let i = 0
  const isBlank = (l: string | undefined) => l === undefined || !l.trim()
  const listItem = /^(\s{0,3})([-+*]|\d+[.)])\s+(.*)$/
  const startsBlock = (l: string) => /^#{1,6}\s/.test(l) || /^\s{0,3}>/.test(l) || /^```/.test(l) || isBreakLine(l) || l.trim() === NEW_PAGE || PICTURE_LINE.test(l) || listItem.test(l)
  while (i < lines.length) {
    const line = lines[i]
    if (isBlank(line)) {
      i++
      continue
    }
    if (isBreakLine(line)) {
      blocks.push({ type: 'horizontalRule', attrs: { id: pool.breaks.shift() ?? null } })
      i++
      continue
    }
    if (line.trim() === NEW_PAGE) {
      blocks.push({ type: PAGE_BREAK })
      i++
      continue
    }
    const shown = PICTURE_LINE.exec(line)
    if (shown) {
      // Back to the picture it names, wherever it's been moved to. What's written in the brackets is its description.
      const at = pool.pictures.findIndex((p) => p.attrs?.image === shown[2])
      const [was] = pool.pictures.splice(Math.max(0, at), at < 0 ? 0 : 1)
      const said = unescape(shown[1])
      const { alt, name } = readPicture(was?.attrs)
      blocks.push({ type: PICTURE, attrs: was ? { ...was.attrs, ...(said !== (alt || name).replace(/\s+/g, ' ') && { alt: said }) } : { ...readPicture({ image: shown[2], name: said }) } })
      i++
      continue
    }
    const heading = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line)
    if (heading) {
      blocks.push({ type: 'heading', attrs: { level: Math.max(1, heading[1].length - 1) }, content: parseInline(heading[2], defs, pool) })
      i++
      continue
    }
    if (/^```/.test(line)) {
      const code: string[] = []
      i++
      while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++])
      i++
      const text = code.join('\n')
      blocks.push({ type: 'codeBlock', ...(text && { content: [{ type: 'text', text }] }) })
      continue
    }
    if (/^\s{0,3}>/.test(line)) {
      const inner: string[] = []
      while (i < lines.length && /^\s{0,3}>/.test(lines[i])) inner.push(lines[i++].replace(/^\s{0,3}> ?/, ''))
      blocks.push({ type: 'blockquote', content: parseBlocks(inner, defs, pool) })
      continue
    }
    const first = listItem.exec(line)
    if (first) {
      const ordered = /\d/.test(first[2])
      const items: string[][] = []
      while (i < lines.length) {
        const m = listItem.exec(lines[i])
        if (m && /\d/.test(m[2]) === ordered && m[1].length <= first[1].length) {
          items.push([m[3]])
          i++
          continue
        }
        // Lines indented under the item belong to it; a blank line only if more of the item follows.
        const indent = /^(\s+)/.exec(lines[i])?.[1].length ?? 0
        if (items.length && !isBlank(lines[i]) && indent >= 2) {
          items.at(-1)!.push(lines[i].replace(/^\s{2,4}/, ''))
          i++
          continue
        }
        if (items.length && isBlank(lines[i]) && i + 1 < lines.length && (/^\s{2,}\S/.test(lines[i + 1]) || (listItem.test(lines[i + 1]) && /\d/.test(listItem.exec(lines[i + 1])![2]) === ordered))) {
          items.at(-1)!.push('')
          i++
          continue
        }
        break
      }
      blocks.push({
        type: ordered ? 'orderedList' : 'bulletList',
        content: items.map((item) => {
          const inner = parseBlocks(item, defs, pool)
          return { type: 'listItem', content: inner.length ? inner : [{ type: 'paragraph' }] }
        }),
      })
      continue
    }
    const para: string[] = []
    while (i < lines.length && !isBlank(lines[i]) && (para.length === 0 || !startsBlock(lines[i]))) para.push(lines[i++])
    const content = parseInline(para.join('\n'), defs, pool)
    blocks.push(content.length ? { type: 'paragraph', content } : { type: 'paragraph' })
  }
  return blocks
}

/** A picture on a line of its own, named by its id. */
const PICTURE_LINE = /^\s{0,3}!\[((?:\\.|[^\]\\])*)\]\((pic_[0-9a-f]+)\)\s*$/

/** A scene break as writers type it: `* * *`, `***`, `---`, `___`, `#`, `⁂`. */
const isBreakLine = (line: string) => /^\s{0,3}(?:(?:\*\s*){3,}|(?:-\s*){3,}|(?:_\s*){3,}|#|⁂)\s*$/.test(line)

/** Front matter's `key: value` lines (quoted values unquoted). */
function readFrontMatter(lines: string[]): Record<string, string> {
  const out: Record<string, string> = {}
  for (const line of lines) {
    const m = /^([\w-]+):\s*(.*)$/.exec(line)
    if (!m) continue
    let value = m[2].trim()
    if (value.startsWith('"')) {
      try {
        value = JSON.parse(value) as string
      } catch {
        value = value.slice(1, -1)
      }
    } else if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1).replace(/''/g, "'")
    out[m[1]] = value
  }
  return out
}

const STATUSES: readonly ChapterStatus[] = ['draft', 'revising', 'done']

/**
 * Read a chapter's Markdown file. `current` is the chapter's text as Inkwell
 * has it: its scene breaks and notes give their ids back, in order.
 */
export function markdownToChapter(markdown: string, current?: JSONContent): ReadChapter {
  let lines = markdown.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n')
  let front: Record<string, string> = {}
  if (lines[0]?.trim() === '---') {
    const end = lines.indexOf('---', 1)
    if (end > 0) {
      front = readFrontMatter(lines.slice(1, end))
      lines = lines.slice(end + 1)
    }
  }
  // Footnote definitions, wherever they are (a line indented under one continues it).
  const defs = new Map<string, string>()
  const body: string[] = []
  for (let i = 0; i < lines.length; i++) {
    const def = /^\[\^([^\]\s]+)\]:\s?(.*)$/.exec(lines[i])
    if (!def) {
      body.push(lines[i])
      continue
    }
    const text = [def[2]]
    while (i + 1 < lines.length && /^\s{2,}\S/.test(lines[i + 1])) text.push(lines[++i].trim())
    defs.set(def[1], unescape(text.join('\n')))
  }
  // The title: the first line, if it's a "# " heading.
  let title: string | undefined
  const firstLine = body.findIndex((l) => l.trim())
  const heading = firstLine >= 0 ? /^#\s+(.*?)\s*#*\s*$/.exec(body[firstLine]) : null
  if (heading) {
    title = unescape(heading[1])
    body.splice(firstLine, 1)
  }
  const content = parseBlocks(body, defs, idsOf(current))
  const status = STATUSES.find((s) => s === front.status)
  return {
    ...(front.inkwell && { id: front.inkwell }),
    ...(title !== undefined && { title }),
    ...(status && { status }),
    ...('synopsis' in front && { synopsis: front.synopsis }),
    content: { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] },
  }
}

/** Markdown's backslash escapes taken out of plain text. */
const unescape = (text: string) => text.replace(/\\([!-/:-@[-`{-~])/g, '$1')
