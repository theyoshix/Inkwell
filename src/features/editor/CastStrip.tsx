import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import type { Id } from '@/domain/types'
import { CardFace } from '@/features/canvas/cards'
import { findAppearances } from '@/features/canvas/storyMap'
import { useFloatingCards } from '@/features/codex/pinnedCards'
import { sceneEyes } from '@/features/pov/pov'
import { useProjectStore } from '@/features/project/projectStore'
import { chapterScenes, sceneCast, sceneIndexAt } from '@/features/scenes/scenes'
import { openMenuBelow } from '@/ui'
import { editorBridge } from './editorBridge'
import { SCENE_BREAK } from './sceneBreak'
import './namePreview.css'

/** Faces shown before the rest fold into "+n", and beside a chapter's title. */
const SHOWN = 8
const SHOWN_COMPACT = 5

/** Scene breaks before the cursor in the open editor: which scene it's in. */
function useBreaksBeforeCursor(): number {
  const [breaks, setBreaks] = useState(0)
  useEffect(() => {
    let detach: (() => void) | undefined
    const follow = (editor: ReturnType<typeof editorBridge.get>) => {
      detach?.()
      detach = undefined
      if (!editor) return
      const count = () => {
        const at = editor.state.selection.from
        let n = 0
        editor.state.doc.forEach((node, pos) => {
          if (node.type.name === SCENE_BREAK && pos < at) n++
        })
        setBreaks(n)
      }
      count()
      editor.on('selectionUpdate', count)
      editor.on('update', count)
      detach = () => {
        editor.off('selectionUpdate', count)
        editor.off('update', count)
      }
    }
    follow(editorBridge.get())
    const unsubscribe = editorBridge.subscribe(follow)
    return () => {
      unsubscribe()
      detach?.()
    }
  }, [])
  return breaks
}

/**
 * Who and what appears in this chapter, as faces along its header, most
 * mentioned first (from who-appears-where, the same data as the canvas).
 * In a chapter with scene breaks, the label switches it to the scene the
 * cursor is in. Click a face to pin their card while you write. Shows
 * nothing until the chapter mentions someone from the codex. `compact`, for
 * beside the title: fewer faces, and words only where there's a scene to pick.
 */
export function CastStrip({ chapterId, compact }: { chapterId: Id; compact?: boolean }) {
  // The prose changes on every keystroke: look again once typing settles.
  const project = useDeferredValue(useProjectStore((s) => s.project))
  const [byScene, setByScene] = useState(false)
  const breaks = useBreaksBeforeCursor()
  const chapter = project.chapters[chapterId]
  const scenes = useMemo(() => (chapter ? chapterScenes(chapter) : []), [chapter])
  const scene = chapter && scenes.length > 1 ? scenes[Math.min(sceneIndexAt(chapter.content, breaks), scenes.length - 1)] : undefined
  const perScene = byScene && !!scene

  const cast = useMemo(() => {
    const ids = perScene ? sceneCast(scene, project.codex, sceneEyes(chapter, project.codex, scene.key)?.id) : (findAppearances(project).byChapter[chapterId] ?? [])
    return ids.flatMap((id) => (project.codex[id] ? [project.codex[id]] : []))
  }, [project, chapterId, chapter, perScene, scene])
  if (cast.length === 0 && !perScene) return null

  const pin = (id: Id) => useFloatingCards.getState().pin(id)
  const most = compact ? SHOWN_COMPACT : SHOWN
  const shown = cast.slice(0, most)
  const rest = cast.slice(most)
  const label = perScene ? `In scene ${scene.number}` : 'In this chapter'
  return (
    <div className="cast-strip" aria-label={label}>
      {scene ? (
        <button
          className="cast-strip-label cast-strip-switch"
          aria-pressed={perScene}
          onClick={() => setByScene((b) => !b)}
          data-tip={perScene ? 'Show everyone in the chapter' : 'Show who is in the scene you are writing'}
        >
          {compact ? (perScene ? `Scene ${scene.number}` : 'Chapter') : label}
        </button>
      ) : (
        !compact && <span className="cast-strip-label">{label}</span>
      )}
      {perScene && cast.length === 0 && <span className="cast-strip-label">No one yet</span>}
      {shown.map((e) => (
        <button key={e.id} className="cast-strip-face" onClick={() => pin(e.id)} data-tip={`${e.name}: pin their card`} aria-label={`Pin ${e.name}'s card`}>
          <CardFace kind={e.kind} name={e.name} image={e.image ? project.images?.[e.image] : undefined} size={24} />
        </button>
      ))}
      {rest.length > 0 && (
        <button
          className="cast-strip-more"
          aria-haspopup="menu"
          onClick={(ev) => openMenuBelow(ev.currentTarget, rest.map((e) => ({ label: e.name, onSelect: () => pin(e.id) })))}
        >
          +{rest.length}
        </button>
      )}
    </div>
  )
}
