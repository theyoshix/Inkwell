import type { Id } from '@/domain/types'
import { editorFor } from '@/features/editor/openEditor'
import type { Step } from '@/features/project/history'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useProofreadStore } from '@/features/proofread/proofreadStore'
import { useReadThroughStore } from '@/features/readThrough/readThroughStore'
import { putIdeas } from '@/features/ideas/ideasActions'
import { useCompanionStore } from '@/features/lunaris/companionStore'
import { setFactAt } from '@/features/codex/facts'
import { remember } from '@/features/memory/memoryStore'
import { usePrefsStore } from '@/ui/prefs/prefsStore'
import { draftScene } from '@/features/sceneDraft/draftScene'
import { useBookReadStore } from '@/features/bookRead/bookReadStore'
import { startRehearsal } from '@/features/rehearsal/rehearse'
import { summarizeChapter } from './summarize'
import { useReadAloudStore } from '@/features/readAloud/readAloudStore'
import { useSynopsisStore } from '@/features/synopsis/synopsisStore'
import { sumUpToday } from '@/features/wrapUp/wrapUpStore'
import { useAiStore, type ChatActionItem } from './aiStore'
import { findChapter, findEntry, planAction, type ChatAction } from './chatActions'

/** The undo step each confirmed group of actions made, by group id. */
const steps = new Map<string, Step>()

/** Whether a chapter is open in the writing view (proofreading needs one). */
export function canProofreadNow(): boolean {
  const { view, activeChapterId } = useWorkspaceStore.getState()
  return view === 'write' && !!activeChapterId
}

/**
 * Do some of a reply's actions, together (one undo step), and say on its
 * card what came of each.
 * @returns per action, null when done or why it couldn't be.
 */
export function doItems(turnId: string, items: ChatActionItem[]): (string | null)[] {
  const group = crypto.randomUUID()
  const results = runActions(group, items.map((i) => i.action))
  const { setActionState } = useAiStore.getState()
  items.forEach((item, n) => {
    const problem = results[n]
    setActionState(turnId, [item.id], problem ? { status: 'failed', note: problem } : { status: 'done', group })
  })
  return results
}

/** Proofread (opening the chapter first, if one is named), and say in the chat how it went: the marks are in the chapter, which may not be where the writer is looking. */
async function proofreadInChat(scope: 'chapter' | 'selection', chapterId?: Id) {
  if (chapterId && !(await editorFor(chapterId))) return
  await useProofreadStore.getState().run(scope)
  const { status, found, unplaced, unreadable, error } = useProofreadStore.getState()
  // Stopped with nothing to tell, or its chapter was closed.
  if (status === 'idle') return
  const things = (n: number) => (n === 1 ? 'one thing' : `${n} things`)
  const parts = [
    error ?? (found ? `I marked ${things(found)} in the text. They’re listed above, to accept or dismiss.` : unreadable ? '' : 'I found nothing to fix.'),
    unplaced.length > 0 && `I couldn’t match ${things(unplaced.length)} to the text.`,
    unreadable > 0 && `My model’s answer for ${unreadable === 1 ? 'one part' : `${unreadable} parts`} made no sense, so ${unreadable === 1 ? 'it isn’t' : 'they aren’t'} checked. Ask again to retry.`,
  ].filter(Boolean)
  useAiStore.setState((s) => ({ turns: [...s.turns, { id: crypto.randomUUID(), role: 'assistant', content: parts.join(' '), local: true, mood: error ? 'concerned' : 'happy', companionId: useCompanionStore.getState().activeId }] }))
}

/**
 * Do actions, together, so the project changes they
 * make are one undo step (changes in one tick join one step; see history.ts).
 * Each is checked again first, as the project may have changed since its card
 * was drawn.
 * @returns per action, null when done or why it couldn't be.
 */
export function runActions(group: string, actions: ChatAction[]): (string | null)[] {
  const store = useProjectStore.getState()
  const before = store.history.past.at(-1)
  const results = actions.map((action) => {
    const project = useProjectStore.getState().project
    const plan = planAction(project, action, canProofreadNow(), [], useWorkspaceStore.getState().activeChapterId ?? undefined)
    // Done in order, so an entry added just before is there by now (a plan "waiting for" it is fine).
    if (!plan.ok) return plan.problem
    switch (action.action) {
      case 'add_entry':
        store.upsertCodexEntry({ id: crypto.randomUUID(), kind: action.kind, name: action.name, aliases: action.aliases, summary: action.summary, fields: {} })
        return null
      case 'update_entry': {
        const entry = findEntry(project, action.name)
        if (!entry) return `There's no “${action.name}” in the codex.`
        const aliases = [...entry.aliases]
        for (const a of action.aliases) if (a !== entry.name && !aliases.some((x) => x.toLowerCase() === a.toLowerCase())) aliases.push(a)
        // Details as of the chapter you're in: one that changes later in the story changes there, not at the start.
        const at = useWorkspaceStore.getState().activeChapterId
        const updated = Object.entries(action.details).reduce((e, [key, value]) => setFactAt(e, project, key, at, value), entry)
        store.upsertCodexEntry({ ...updated, summary: action.summary ?? entry.summary, aliases })
        return null
      }
      case 'link': {
        const from = findEntry(project, action.from)?.id ?? findChapter(project, action.from)?.id
        const to = findEntry(project, action.to)?.id ?? findChapter(project, action.to)?.id
        if (!from || !to) return 'One of them is missing.'
        return store.addRelationship(from, to, action.label) ? null : 'They are already linked.'
      }
      case 'add_note':
        store.addNote(action.text)
        return null
      case 'open_chapter': {
        const chapter = findChapter(project, action.title)
        if (!chapter) return `There's no chapter called “${action.title}”.`
        useWorkspaceStore.getState().openChapter(chapter.id)
        return null
      }
      case 'proofread':
        if (useProofreadStore.getState().status === 'running') return 'I’m already proofreading.'
        void proofreadInChat(action.scope, action.chapter ? findChapter(project, action.chapter)?.id : undefined)
        return null
      case 'add_ideas':
        putIdeas(action.ideas, useCompanionStore.getState().active().id)
        return null
      case 'remember':
        if (!usePrefsStore.getState().companionMemory) return 'Memory is off (Settings → Companion → Memory).'
        return remember(action.about, action.text) ? null : 'That’s already remembered.'
      case 'summarize': {
        const chapterId = action.chapter ? findChapter(project, action.chapter)?.id : useWorkspaceStore.getState().activeChapterId
        if (!chapterId) return 'Open a chapter first.'
        return summarizeChapter(chapterId) ? null : 'I’m still answering. Ask again when that’s done.'
      }
      case 'draft_scene': {
        const chapterId = action.chapter ? findChapter(project, action.chapter)?.id : useWorkspaceStore.getState().activeChapterId
        return chapterId ? draftScene({ ...action, chapterId }) : 'Open a chapter first.'
      }
      case 'read_book':
        if (useBookReadStore.getState().status === 'running') return 'I’m already reading it.'
        void useBookReadStore.getState().run({ fresh: action.fresh })
        return null
      case 'rehearse': {
        const cast = [...new Set(action.names.map((n) => findEntry(project, n)!.id))]
        const chapterId = action.chapter ? findChapter(project, action.chapter)?.id : (useWorkspaceStore.getState().activeChapterId ?? undefined)
        // Once this card is settled: the rehearsal opens under it.
        queueMicrotask(() => startRehearsal({ cast, chapterId, as: action.as && cast.length < 2 ? findEntry(project, action.as)?.id : undefined }, action.setup))
        return null
      }
      case 'keep_synopsis':
        store.change((p) => ({ ...p, chapters: { ...p.chapters, [action.chapterId]: { ...p.chapters[action.chapterId], synopsis: action.text } } }), { label: 'keep a synopsis' })
        return null
      case 'synopsis':
        useSynopsisStore.getState().show()
        useSynopsisStore.getState().setKind(action.kind)
        return null
      case 'read_aloud':
        void useReadAloudStore.getState().start()
        return null
      case 'wrap_up': {
        const { activeChapterId } = useWorkspaceStore.getState()
        return activeChapterId && sumUpToday(activeChapterId) ? null : 'There isn’t enough new in this chapter today to sum up.'
      }
      case 'read_through': {
        if (useReadThroughStore.getState().status === 'running') return 'A read-through is already going.'
        const chapterId = action.chapter ? findChapter(project, action.chapter)?.id : undefined
        void useReadThroughStore.getState().run({ chapterId, focus: action.focus })
        return null
      }
    }
  })
  const after = useProjectStore.getState().history.past.at(-1)
  if (after && after !== before) steps.set(group, after)
  return results
}

/**
 * Whether a group's changes can still be undone from its card: it made a
 * step, and that step is still the latest (nothing changed since).
 */
export function canUndoGroup(group: string): boolean {
  const step = steps.get(group)
  return !!step && useProjectStore.getState().history.past.at(-1) === step
}

/** Undo a group's changes (see canUndoGroup). @returns false if it couldn't. */
export function undoGroup(group: string): boolean {
  if (!canUndoGroup(group)) return false
  steps.delete(group)
  return useProjectStore.getState().undo()
}
