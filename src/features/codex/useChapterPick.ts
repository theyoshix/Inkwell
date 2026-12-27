import { useDeferredValue, useMemo, useState } from 'react'
import type { CodexEntry, Id } from '@/domain/types'
import { findAppearances } from '@/features/canvas/storyMap'
import { useFindBarStore } from '@/features/editor/find/findBarStore'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { appearancesOf, type Appearance } from './dossier'
import { useStoryTimeStore } from './storyTimeStore'
import { stripOf, type StripChapter } from './strip'

/** The chapter an entry's panel is looking at, and what the strip needs to show it. */
export interface ChapterPick {
  /** Every chapter of the book, as the entry's strip shows it. */
  strip: StripChapter[]
  /** The chapters that name the entry, with their first mention. */
  appearances: Appearance[]
  /** The chapter picked, or null for the start of the book. */
  asOf: Id | null
  /** Whether the writer picked it (rather than it following the chapter they're in). */
  chosen: boolean
  /** Whether the strip has a place before the first chapter: once a detail changes in the book, the start is somewhere to go back to. */
  hasStart: boolean
  /** Look at another chapter (null: the start). Picking the chapter you're in goes back to following it. */
  pick: (chapterId: Id | null) => void
}

/**
 * Which chapter an entry's panel looks at: the one the writer picked, on its
 * strip or for the whole canvas (storyTimeStore), whichever came last; else the chapter they're in; else the first that names the entry;
 * else the start. A picked chapter since deleted goes back to following.
 */
export function useChapterPick(entry: CodexEntry): ChapterPick {
  // The prose changes as you type elsewhere: look again once it settles.
  const project = useDeferredValue(useProjectStore((s) => s.project))
  const activeChapterId = useWorkspaceStore((s) => s.activeChapterId)
  // undefined: follow the chapter you're in; null: at the start.
  const [picked, setPicked] = useState<Id | null | undefined>(undefined)
  const everywhere = useStoryTimeStore((s) => s.picked)
  const [seen, setSeen] = useState(everywhere)
  if (everywhere !== seen) {
    setSeen(everywhere)
    setPicked(undefined)
  }
  const { strip, appearances } = useMemo(() => {
    const apps = findAppearances(project)
    return { strip: stripOf(entry, project, apps), appearances: appearancesOf(entry, project, apps) }
  }, [entry, project])

  const live = (id: Id | null | undefined) => (id && strip.some((c) => c.chapterId === id) ? id : null)
  const look = picked === undefined ? everywhere : picked
  const asOf = look === null ? null : (live(look) ?? live(activeChapterId) ?? appearances[0]?.chapterId ?? null)
  return {
    strip,
    appearances,
    asOf,
    chosen: look === null || !!live(look),
    hasStart: look === null || strip.some((c) => c.changes.length > 0),
    pick: (chapterId) => setPicked(chapterId !== null && chapterId === activeChapterId && everywhere === undefined ? undefined : chapterId),
  }
}

/** Open a chapter, at a mention of `name` when it's given: the first, or match number `nth` (found in the find bar, as the timeline does). */
export function openAtMention(chapterId: Id, name?: string, nth = 0): void {
  useWorkspaceStore.getState().openChapter(chapterId)
  if (name) useFindBarStore.getState().showMatch({ query: name, caseSensitive: false, wholeWord: true, chapterId, index: nth })
}
