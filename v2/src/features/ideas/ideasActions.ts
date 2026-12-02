/**
 * Ideas board changes that reach beyond the board: ideas arriving from the
 * companion, and promoting an idea to a codex entry or a story-map note.
 * Each is one undo step (changes in one tick join one step).
 */
import { newId, type CodexKind, type Id, type IdeaCard } from '@/domain/types'
import { useFloatingCards } from '@/features/codex/pinnedCards'
import { useProjectStore } from '@/features/project/projectStore'
import { addIdeas, nameFromIdea, removeIdeas } from './ideas'

/** Put ideas on the board, placed together below what's there. @returns their ids. */
export function putIdeas(texts: string[], author: IdeaCard['author'], at?: { x: number; y: number }): Id[] {
  let ids: Id[] = []
  const clean = texts.map((t) => t.trim()).filter(Boolean)
  if (!clean.length) return ids
  useProjectStore.getState().updateIdeas((board) => {
    const result = addIdeas(board, clean, author, at)
    ids = result.ids
    return result.board
  }, { label: clean.length === 1 ? 'add an idea' : 'add ideas' })
  return ids
}

/**
 * Make an idea a codex entry: its first line is the name, the rest the
 * summary. The idea leaves the board and the entry's card is pinned, so its
 * details can be filled in straight away.
 * @returns the entry's id, or null if the idea is gone or empty.
 */
export function promoteToEntry(ideaId: Id, kind: CodexKind): Id | null {
  const store = useProjectStore.getState()
  const idea = store.project.ideas?.cards[ideaId]
  const name = idea ? nameFromIdea(idea.text) : ''
  if (!idea || !name) return null
  const [, ...rest] = idea.text.trim().split('\n')
  const summary = rest.join('\n').trim() || (idea.text.trim() !== name ? idea.text.trim() : '')
  const id = newId('cx')
  store.upsertCodexEntry({ id, kind, name, aliases: [], summary, fields: {} })
  store.updateIdeas((board) => removeIdeas(board, [ideaId]), { label: 'promote an idea' })
  useFloatingCards.getState().pin(id)
  return id
}

/** Move an idea to the story map as a note. @returns the note's id, or null if the idea is gone. */
export function promoteToNote(ideaId: Id): Id | null {
  const store = useProjectStore.getState()
  const idea = store.project.ideas?.cards[ideaId]
  if (!idea) return null
  const id = store.addNote(idea.text)
  store.updateIdeas((board) => removeIdeas(board, [ideaId]), { label: 'promote an idea' })
  return id
}
