/**
 * "Summarize this chapter": the companion reads the whole chapter, in parts
 * when it's long, and writes its summary in the chat, with a card to keep it
 * as the chapter's synopsis.
 */
import type { Id } from '@/domain/types'
import { povContext } from '@/features/pov/pov'
import { useProjectStore } from '@/features/project/projectStore'
import { cleanReply, draftMessages, gapPieces } from '@/features/synopsis/askSynopsis'
import { docToText } from '@/lib/text/words'
import { useAiStore } from './aiStore'
import { workInChat } from './chatWork'

/**
 * Summarize a chapter in the chat; several take turns.
 * @returns false when she's busy answering a message.
 */
export function summarizeChapter(chapterId: Id): boolean {
  return workInChat({
    chapterId,
    async run({ update, ask }) {
      const { project } = useProjectStore.getState()
      const chapter = project.chapters[chapterId]
      if (!chapter) return update({ content: 'That chapter isn’t in the book any more.' })
      const label = `${project.chapterOrder.indexOf(chapterId) + 1} · ${chapter.title || 'Untitled'}`
      const gap = { label, text: docToText(chapter.content).trim(), pov: povContext(chapter, project.codex)?.text }
      const pieces = gapPieces(gap, useAiStore.getState().contextWindow.tokens)
      let soFar = ''
      for (const [n, piece] of pieces.entries()) {
        const last = n === pieces.length - 1
        if (!last) update({ content: `*reads part ${n + 1} of ${pieces.length}*` })
        soFar = await ask(draftMessages(gap, piece, { n: n + 1, of: pieces.length, soFar }, project.houseStyle), {
          temperature: 0.4,
          maxTokens: 1024,
          clean: cleanReply,
          onText: last ? (content) => update({ content }) : undefined,
        })
      }
      update({ content: soFar, actions: [{ id: crypto.randomUUID(), action: { action: 'keep_synopsis', chapterId, text: soFar } }] })
    },
  })
}
