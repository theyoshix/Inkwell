/**
 * Putting readers' comments back on the prose: each is matched to its
 * chapter, then to its paragraph (by the paragraph's words, as it was sent),
 * then to its characters. A paragraph changed since is found by the passage's
 * own words instead; a comment whose passage can't be found at all goes on the
 * chapter's first words, quoting the passage it was on. Pure but for the
 * schema.
 */
import type { JSONContent } from '@tiptap/react'
import { Transform } from '@tiptap/pm/transform'
import { COMMENT_MARK, READER_PREFIX, type CommentAttrs } from '@/features/comments/commentMark'
import { chapterDoc } from '@/features/search/searchProject'
import { newId, type Id, type Project } from '@/domain/types'
import { chapterIdOf, textBlocks, type TextBlock } from './locate'
import type { ReturnedComment, ReturnedFile, Spot } from './readReturned'

/** A comment and where it goes. */
export interface Placement {
  chapterId: Id
  from: number
  to: number
  comment: ReturnedComment
  /** On its own passage (false: the passage wasn't found, so it's on the chapter's first words). */
  exact: boolean
}

/** Where the comments go, and those that can't go anywhere (their chapter isn't in the book). */
export interface PlacedComments {
  placed: Placement[]
  unplaced: ReturnedComment[]
}

/** The word around a position in a block (for a comment on a point), as a range. */
function wordAround(block: TextBlock, offset: number): [number, number] | null {
  const isWord = (ch: string | undefined) => !!ch && /[\p{L}\p{N}'’-]/u.test(ch)
  let a = Math.min(offset, block.text.length)
  while (a < block.text.length && !isWord(block.text[a])) a++
  if (a >= block.text.length) {
    a = Math.min(offset, block.text.length) - 1
    while (a >= 0 && !isWord(block.text[a])) a--
    if (a < 0) return null
  }
  let b = a
  while (a > 0 && isWord(block.text[a - 1])) a--
  while (b < block.text.length && isWord(block.text[b])) b++
  return [block.at[a], block.at[b - 1] + 1]
}

/**
 * Where each comment goes in the book as it is now.
 * @param file The returned copy, read (readReturned.ts).
 */
export function placeComments(project: Pick<Project, 'chapters' | 'chapterOrder'>, file: ReturnedFile): PlacedComments {
  const placed: Placement[] = []
  const unplaced: ReturnedComment[] = []
  const docs = new Map<Id, TextBlock[]>()
  const blocksFor = (id: Id) => {
    if (!docs.has(id)) {
      const doc = chapterDoc(project.chapters[id].content)
      docs.set(id, doc ? textBlocks(doc) : [])
    }
    return docs.get(id)!
  }

  for (const comment of file.comments) {
    const sent = file.chapters[comment.chapter]
    const chapterId = sent ? chapterIdOf(project, sent.bookmark, sent.title) : null
    if (!chapterId) {
      unplaced.push(comment)
      continue
    }
    const blocks = blocksFor(chapterId)
    // The chapter's own paragraphs, after its title.
    const paras = sent.paragraphs
    /** The block a sent paragraph is now: the same words, the same how-many-th time they appear. */
    const blockOf = (para: number): TextBlock | null => {
      const words = paras[para]
      const nth = paras.slice(0, para).filter((p) => p === words).length
      const same = blocks.filter((b) => b.text === words)
      return same[Math.min(nth, same.length - 1)] ?? null
    }
    const posOf = (spot: Spot): number | null => {
      const block = blockOf(spot.para)
      return block ? (block.at[spot.offset] ?? block.at.at(-1)!) : null
    }

    let from = posOf(comment.start)
    let to = posOf(comment.end)
    let exact = from !== null && to !== null
    if (exact && from === to) {
      const block = blockOf(comment.start.para)!
      const word = wordAround(block, comment.start.offset)
      if (word) [from, to] = word
      else exact = false
    }
    if (!exact && comment.quote) {
      // The paragraph changed: look for the passage itself.
      for (const block of blocks) {
        const at = block.text.indexOf(comment.quote)
        if (at >= 0 && !comment.quote.includes('\n')) {
          from = block.at[at]
          to = block.at[at + comment.quote.length - 1] + 1
          exact = true
          break
        }
      }
    }
    if (!exact || from === null || to === null || from >= to) {
      const first = blocks.find((b) => b.text.trim())
      const word = first ? wordAround(first, 0) : null
      if (!word) {
        unplaced.push(comment)
        continue
      }
      ;[from, to] = word
      exact = false
    }
    placed.push({ chapterId, from, to, comment, exact })
  }
  return { placed, unplaced }
}

/** A comment's note: the reader's words, and the passage it was on when that couldn't be found. */
const noteOf = (p: Placement) => (p.exact || !p.comment.quote ? p.comment.text : `On “${p.comment.quote}”: ${p.comment.text}`)

/**
 * A chapter's content with comments added as prose comments, each by its
 * reader (`reader:<name>`).
 * @param now When they're added, for comments the file gives no date.
 */
export function withComments(content: JSONContent, placements: Placement[], now = new Date()): JSONContent {
  const doc = chapterDoc(content)
  if (!doc) return content
  const type = doc.type.schema.marks[COMMENT_MARK]
  const tr = new Transform(doc)
  for (const p of placements) {
    const created = p.comment.date && !Number.isNaN(Date.parse(p.comment.date)) ? new Date(p.comment.date).toISOString() : now.toISOString()
    const attrs: CommentAttrs = { id: newId('cm'), text: noteOf(p), author: `${READER_PREFIX}${p.comment.author}`, created, resolved: p.comment.done }
    tr.addMark(p.from, p.to, type.create(attrs))
  }
  return tr.doc.toJSON() as JSONContent
}
