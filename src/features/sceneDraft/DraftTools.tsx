import type { ConversationTurn } from '@/features/ai/aiStore'
import { useProjectStore } from '@/features/project/projectStore'
import { chapterScenes } from '@/features/scenes/scenes'
import { holdsDraft, placeDraft } from './placeDraft'
import { draftLength } from './sceneBrief'

/** On a scene's draft: put it in the scene (after anything written there), whatever is open. */
export function DraftTools({ text, draftOf }: { text: string; draftOf: NonNullable<ConversationTurn['draftOf']> }) {
  const chapter = useProjectStore((s) => s.project.chapters[draftOf.chapterId])
  const scene = chapter && chapterScenes(chapter).find((s) => s.key === draftOf.sceneKey)
  if (!scene) return <span className="muted">Its scene isn’t in the book any more.</span>
  // Told by the text itself, so undoing it offers it again.
  const placed = holdsDraft(scene.text, text)
  return (
    <button
      disabled={placed}
      data-tip={placed ? undefined : `${draftLength(text)}, ${scene.words ? 'after what’s written there' : 'in its place in the chapter'}. Ctrl+Z takes it out again`}
      onClick={() => void placeDraft(draftOf.chapterId, draftOf.sceneKey, text)}
    >
      {placed ? 'Put in' : `Put it in ${draftOf.label}`}
    </button>
  )
}
