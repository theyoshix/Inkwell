/** Putting a scene's draft in its place in the chapter, when the writer says so. */
import type { Editor, JSONContent } from '@tiptap/react'
import { TextSelection } from '@tiptap/pm/state'
import type { Id } from '@/domain/types'
import { editorFor } from '@/features/editor/openEditor'
import { fallbackSceneId, SCENE_BREAK } from '@/features/editor/sceneBreak'
import { OPENING_SCENE } from '@/features/scenes/scenes'

/** A draft's paragraphs, with *words* in italics. */
export function draftParagraphs(text: string): JSONContent[] {
  return text
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => ({
      type: 'paragraph',
      content: p
        .split(/(?<![\p{L}\p{N}*])\*([^*\s](?:[^*]*[^*\s])?)\*(?![\p{L}\p{N}*])/u)
        .flatMap((piece, i) => (piece ? [{ type: 'text', text: piece, ...(i % 2 && { marks: [{ type: 'italic' }] }) }] : [])),
    }))
}

/** Whether a scene's text has a draft in it already, as it was drafted. */
export function holdsDraft(sceneText: string, draft: string): boolean {
  const lines = draftParagraphs(draft).map((p) => (p.content ?? []).map((n) => n.text).join(''))
  return lines.length > 0 && sceneText.includes(lines.join('\n'))
}

/** Where a scene's draft goes: after its text, in place of the blank lines there. Null when the scene is gone. */
export function draftPlace(editor: Editor, sceneKey: string): { from: number; to: number } | null {
  const { doc } = editor.state
  let key = OPENING_SCENE
  let ordinal = 0
  let place: { from: number; to: number } | null = key === sceneKey ? { from: 0, to: 0 } : null
  doc.forEach((node, pos) => {
    if (node.type.name === SCENE_BREAK) {
      ordinal++
      key = (node.attrs.id as string | null) || fallbackSceneId(ordinal)
      if (key === sceneKey) place = { from: pos + node.nodeSize, to: pos + node.nodeSize }
    } else if (key === sceneKey) {
      const end = pos + node.nodeSize
      const blank = node.isTextblock && !node.textContent.trim() && !node.childCount
      place = { from: blank && place ? place.from : end, to: end }
    }
  })
  return place
}

/**
 * Put a draft in its scene, as one undo step, opening the chapter if needed.
 * @returns false when the scene isn't there any more.
 */
export async function placeDraft(chapterId: Id, sceneKey: string, text: string): Promise<boolean> {
  const editor = await editorFor(chapterId)
  if (!editor) return false
  // The scene-id plugin may still be giving older breaks their ids: let it finish.
  await new Promise((r) => setTimeout(r, 0))
  const place = draftPlace(editor, sceneKey)
  const paragraphs = draftParagraphs(text)
  if (!place || !paragraphs.length) return false
  const { schema, tr } = editor.state
  tr.replaceWith(place.from, place.to, paragraphs.map((p) => schema.nodeFromJSON(p)))
  editor.view.dispatch(tr.setSelection(TextSelection.near(tr.doc.resolve(place.from + 1))).scrollIntoView())
  editor.commands.focus()
  return true
}
