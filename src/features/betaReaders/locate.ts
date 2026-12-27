/**
 * Finding a returned copy's chapters and paragraphs in the book: shared by
 * readers' comments (placeComments.ts) and an editor's changes
 * (features/editorEdits).
 */
import type { Node as PMNode } from '@tiptap/pm/model'
import type { Id, Project } from '@/domain/types'
import { SCENE_BREAK } from '@/features/editor/sceneBreak'
import { chapterBookmark } from '@/features/export/manuscript'

/** A textblock's words, and the document position of each character. */
export interface TextBlock {
  text: string
  /** Position of each character of `text`; then the block's end. */
  at: number[]
}

/**
 * The chapter's textblocks (paragraphs, headings), their words as the copy
 * wrote them.
 * @param breaks Scene breaks too, as the "* * *" they are in the copy.
 */
export function textBlocks(doc: PMNode, breaks = false): TextBlock[] {
  const blocks: TextBlock[] = []
  doc.descendants((node, pos) => {
    if (breaks && node.type.name === SCENE_BREAK) blocks.push({ text: '* * *', at: [pos, pos, pos, pos, pos, pos + 1] })
    if (!node.isTextblock) return true
    const block: TextBlock = { text: '', at: [] }
    node.forEach((child, offset) => {
      const start = pos + 1 + offset
      if (child.isText) {
        for (let i = 0; i < child.text!.length; i++) block.at.push(start + i)
        block.text += child.text
      } else if (child.type.name === 'hardBreak') {
        block.at.push(start)
        block.text += '\n'
      }
      // Notes (atoms) have no words in the copy.
    })
    block.at.push(pos + node.nodeSize - 1)
    blocks.push(block)
    return false
  })
  return blocks
}

/** The chapter of the book a returned chapter is: by its bookmark, else by its title. */
export function chapterIdOf(project: Pick<Project, 'chapters' | 'chapterOrder'>, bookmark: string | null, title: string): Id | null {
  if (bookmark) {
    const id = project.chapterOrder.find((c) => chapterBookmark(c) === bookmark)
    if (id) return id
  }
  const named = project.chapterOrder.filter((c) => project.chapters[c].title.trim().toLowerCase() === title.trim().toLowerCase())
  return named.length === 1 ? named[0] : null
}
