/** The writing view's ⋯ menu: what a chapter's header offers now and then, kept off the page until it's wanted or set. */
import { moodFromOption, MOOD_OPTIONS, NO_MOOD } from '@/domain/chapterStatus'
import type { Id } from '@/domain/types'
import { useCommentsStore } from '@/features/comments/commentsStore'
import { povMenu } from '@/features/pov/povActions'
import { useProjectStore } from '@/features/project/projectStore'
import { useSnapshotStore } from '@/features/snapshots/snapshotStore'
import { threadPicker } from '@/features/threads/threadActions'
import { keysFor, openMenuBelow, type MenuEntry } from '@/ui'
import { useWritingModeStore } from './writingModeStore'

/** Choosing a chapter's mood. */
export function moodMenu(chapterId: Id): MenuEntry[] {
  const mood = useProjectStore.getState().project.chapters[chapterId]?.mood ?? NO_MOOD
  return [
    { kind: 'heading', label: 'Mood' },
    ...MOOD_OPTIONS.map((m): MenuEntry => ({
      label: m.label,
      checked: mood === m.value,
      onSelect: () => useProjectStore.getState().updateChapter(chapterId, { mood: moodFromOption(m.value) }),
    })),
  ]
}

/**
 * The ⋯ menu itself. Its choices (whose eyes, which mood, which thread) open
 * as menus of their own from the same button; once set they show in the header.
 */
export function chapterHeaderMenu(chapterId: Id, button: Element): MenuEntry[] {
  const mode = useWritingModeStore.getState()
  const comments = useCommentsStore.getState()
  return [
    { label: 'Point of view…', onSelect: () => openMenuBelow(button, povMenu(chapterId)) },
    { label: 'Mood…', onSelect: () => openMenuBelow(button, moodMenu(chapterId)) },
    { label: 'Plot threads…', onSelect: () => openMenuBelow(button, threadPicker(chapterId)) },
    { kind: 'separator' },
    { label: 'Snapshots…', onSelect: () => useSnapshotStore.getState().openPanel(chapterId) },
    { label: 'Typewriter mode', keys: keysFor('write.typewriter'), checked: mode.typewriter, onSelect: mode.toggleTypewriter },
    ...(comments.shown && comments.resolvedCount > 0
      ? [{ label: `Resolved comments (${comments.resolvedCount})`, checked: comments.showResolved, onSelect: () => comments.set({ showResolved: !comments.showResolved }) }]
      : []),
  ]
}
