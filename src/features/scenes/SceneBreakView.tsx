import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react'
import { PovButton } from '@/features/pov/PovButton'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { withSummary } from './scenes'
import './scenes.css'

/**
 * A scene break on the page: ⁂, and under it a quiet field for the next
 * scene's one-line summary, and whose eyes it's seen through if not the
 * chapter's (each shown when it's set, or on hover). Summaries
 * are chapter data, so editing one is a project undo step, like the synopsis.
 */
export function SceneBreakView({ node, selected, editor, getPos }: NodeViewProps) {
  const id = node.attrs.id as string | null
  const chapterId = useWorkspaceStore((s) => s.activeChapterId)
  const summary = useProjectStore((s) => (chapterId && id ? (s.project.chapters[chapterId]?.sceneSummaries?.[id] ?? '') : ''))
  const save = (text: string) => {
    if (!chapterId || !id) return
    const chapter = useProjectStore.getState().project.chapters[chapterId]
    if (chapter) useProjectStore.getState().updateChapter(chapterId, { sceneSummaries: withSummary(chapter.sceneSummaries, id, text) })
  }
  // Back to the prose, just after the break.
  const leave = () => {
    const pos = typeof getPos === 'function' ? getPos() : undefined
    if (typeof pos === 'number') editor.chain().focus().setTextSelection(pos + node.nodeSize + 1).run()
  }
  return (
    <NodeViewWrapper className={selected ? 'scene-break-view is-selected' : 'scene-break-view'} data-scene={id ?? undefined}>
      <div className="scene-break-mark" contentEditable={false} aria-hidden>
        ⁂
      </div>
      <input
        className={summary ? 'scene-break-summary has-text' : 'scene-break-summary'}
        value={summary}
        placeholder="What happens in this scene (optional)"
        aria-label="Scene summary"
        spellCheck
        disabled={!id || !editor.isEditable}
        onChange={(e) => save(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === 'Escape') {
            e.preventDefault()
            leave()
          }
        }}
      />
      {chapterId && id && (
        <span className="scene-break-pov" contentEditable={false}>
          <PovButton chapterId={chapterId} sceneKey={id} compact />
        </span>
      )}
    </NodeViewWrapper>
  )
}
