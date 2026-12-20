/**
 * What the update notice says: in the companion's voice when they have a
 * character, plainly when not. Kept apart from the card so the words are
 * easy to test and to change.
 */

/** Who's speaking: a companion with a character, or plain Inkwell. */
export interface UpdateSpeaker {
  persona: boolean
}

/** The offer, in the card inside a project. */
export function offerLine(who: UpdateSpeaker, version: string): string {
  return who.persona ? `Inkwell ${version} just arrived! I'll save everything before it installs.` : `Inkwell ${version} is ready to install.`
}

/** While it downloads (`done` 0..100, or null while the size is unknown), then installs. */
export function progressLine(who: UpdateSpeaker, done: number | null): string {
  if (done === 100) return who.persona ? 'Installing. See you in a moment!' : 'Installing… Inkwell will restart.'
  const fetching = who.persona ? 'Fetching the new version…' : 'Downloading the update…'
  return done === null ? fetching : `${fetching} ${done}%`
}

/** Markdown links and emphasis reduced to their words. */
const plain = (line: string) =>
  line
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]+/g, '')
    .trim()

/**
 * A few lines of what's new for the card: the notes' first bullet points, or
 * their first sentence when they have none. `more` says the notes hold more
 * than that (What's new shows them all).
 */
export function highlights(notes: string | undefined, max = 3): { lines: string[]; more: boolean } {
  const text = notes?.trim() ?? ''
  if (!text) return { lines: [], more: false }
  const rows = text.split(/\r?\n/)
  const bullets = rows.filter((r) => /^\s*[-*•]\s+/.test(r)).map((r) => plain(r.replace(/^\s*[-*•]\s+/, '')))
  if (bullets.length > 0) {
    return { lines: bullets.slice(0, max), more: bullets.length > max || rows.some((r) => r.trim() && !/^\s*[-*•]\s+/.test(r) && !/^#/.test(r.trim())) }
  }
  const prose = rows.filter((r) => r.trim() && !/^#/.test(r.trim())).map(plain).join(' ')
  const first = /^.+?[.!?](\s|$)/.exec(prose)?.[0].trim() ?? prose
  const line = first.length > 140 ? `${first.slice(0, 137).trimEnd()}…` : first
  return { lines: line ? [line] : [], more: line.length < prose.length }
}

/** One block of release notes: a heading, a paragraph or a list. Text runs keep **bold** apart. */
export type NotesBlock =
  | { kind: 'heading'; text: Run[] }
  | { kind: 'paragraph'; text: Run[] }
  | { kind: 'list'; items: Run[][] }

/** A run of text, bold or not. */
export interface Run {
  text: string
  bold: boolean
}

/** A line's text as runs: links reduced to their words, **bold** kept, other marks dropped. */
function runs(line: string): Run[] {
  const words = line.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/`/g, '')
  return words
    .split(/(\*\*[^*]+\*\*)/)
    .filter(Boolean)
    .map((part) => (/^\*\*[^*]+\*\*$/.test(part) ? { text: part.slice(2, -2), bold: true } : { text: part.replace(/[*_]+/g, ''), bold: false }))
}

/**
 * Release notes (plain text or simple Markdown) as blocks for the What's new
 * dialog: `#` headings, `-`/`*` lists, paragraphs split by blank lines.
 * Anything fancier shows as its words.
 */
export function notesBlocks(notes: string): NotesBlock[] {
  const blocks: NotesBlock[] = []
  let para: string[] = []
  const flush = () => {
    if (para.length) blocks.push({ kind: 'paragraph', text: runs(para.join(' ')) })
    para = []
  }
  for (const raw of notes.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) {
      flush()
      continue
    }
    const heading = /^#{1,6}\s+(.*)$/.exec(line)
    const bullet = /^[-*•]\s+(.*)$/.exec(line)
    if (heading) {
      flush()
      blocks.push({ kind: 'heading', text: runs(heading[1]) })
    } else if (bullet) {
      flush()
      const last = blocks[blocks.length - 1]
      if (last?.kind === 'list') last.items.push(runs(bullet[1]))
      else blocks.push({ kind: 'list', items: [runs(bullet[1])] })
    } else {
      para.push(line)
    }
  }
  flush()
  return blocks
}
