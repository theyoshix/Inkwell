import { CHAPTER_STATUSES, moodLabel } from '@/domain/chapterStatus'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useAdjacentChapters } from '@/features/navigation/useAdjacentChapters'
import { useActiveCompanion } from '@/features/lunaris/companionStore'
import { povOf } from '@/features/pov/pov'
import { EmptyState, Icon, openMenuBelow, Select, useKeys, usePrefsStore } from '@/ui'
import { useEffect, useRef } from 'react'
import { ChapterEditor } from './ChapterEditor'
import { chapterHeaderMenu, moodMenu } from './chapterHeaderMenu'
import { editorBridge } from './editorBridge'
import { centerCursor } from './writingModeExtension'
import { useWritingModeStore } from './writingModeStore'
import './editor.css'
import { PassesButton } from '@/features/revision/RevisionDialogs'
import { PovButton } from '@/features/pov/PovButton'
import { ThreadChips } from '@/features/threads/ThreadChips'
import { CastStrip } from './CastStrip'
import { useCommentsStore } from '@/features/comments/commentsStore'
import { EditsBar } from '@/features/editorEdits/EditsBar'
import { SplitPane } from '@/features/split/SplitPane'
import { useSplitStore } from '@/features/split/splitStore'
import { ChapterTabs } from '@/features/tabs/ChapterTabs'
import { ReadAloudBar } from '@/features/readAloud/ReadAloudBar'
import { useReadAloudStore } from '@/features/readAloud/readAloudStore'
import { OverviewBar } from '@/features/overview/OverviewBar'

/**
 * Full-size, unscaled writing view. The canvas is never used for typing.
 * Focus mode hides the header and footer (and, in App, the side panels);
 * typewriter mode keeps the current line centered. Split view puts another
 * chapter, or this one's notes, beside the page (features/split). Chapter
 * tabs over the header go back to chapters opened earlier (features/tabs);
 * the opt-in overview bar beside the page maps the chapter (features/overview).
 */
export function WriteView() {
  const chapterId = useWorkspaceStore((s) => s.activeChapterId)
  const openChapter = useWorkspaceStore((s) => s.openChapter)
  const chapter = useProjectStore((s) => (chapterId ? s.project.chapters[chapterId] : undefined))
  const updateChapter = useProjectStore((s) => s.updateChapter)
  // For the empty state: the book's first chapter, if it has one.
  const first = useProjectStore((s) => s.project.chapters[s.project.chapterOrder[0]])
  const { prev, next } = useAdjacentChapters(chapterId)
  const mode = useWritingModeStore()
  const comments = useCommentsStore()
  const companion = useActiveCompanion()
  const hasPov = useProjectStore((s) => !!chapter && !!povOf(chapter, s.project.codex))
  const reading = useReadAloudStore((s) => s.status)
  // Focus mode is just the page, so a split waits until it's over.
  const split = useSplitStore((s) => s.side !== null) && !mode.focus
  const overview = usePrefsStore((s) => s.overviewBar) && !mode.focus
  const pageRef = useRef<HTMLDivElement>(null)
  const keys = {
    jump: useKeys('nav.quickJump'),
    typewriter: useKeys('write.typewriter'),
    focus: useKeys('write.focus'),
    listen: useKeys('write.readAloud'),
    prev: useKeys('nav.prevChapter'),
    next: useKeys('nav.nextChapter'),
  }

  // Turning typewriter mode on centers the current line right away.
  useEffect(() => {
    const editor = editorBridge.get()
    if (mode.typewriter && editor) centerCursor(editor.view)
  }, [mode.typewriter, chapterId])

  if (!chapter) {
    return (
      <div className="write-empty">
        <EmptyState
          title={first ? 'No chapter open' : 'No chapters yet'}
          action={
            first
              ? { label: `Open “${first.title || 'Untitled'}”`, onClick: () => useWorkspaceStore.getState().openChapter(first.id) }
              : { label: 'Add the first chapter', onClick: () => useWorkspaceStore.getState().openChapter(useProjectStore.getState().addChapter()) }
          }
        >
          {first ? `Pick one from the binder${keys.jump ? `, or press ${keys.jump} to jump to one` : ''}.` : 'Your book starts with a chapter.'}
        </EmptyState>
      </div>
    )
  }

  return (
    <div
      className={[
        'write-view',
        mode.focus && 'write-view--focus',
        mode.focus && mode.dimOthers && 'write-view--dim',
        mode.typewriter && 'write-view--typewriter',
      ].filter(Boolean).join(' ')}
    >
      {mode.focus && (
        <div className="write-focus-bar">
          <button className={mode.dimOthers ? 'toggle--on' : ''} aria-pressed={mode.dimOthers} onClick={mode.toggleDimOthers} data-tip="Fade every paragraph but the current one">
            Dim
          </button>
          <button className={mode.typewriter ? 'toggle--on' : ''} aria-pressed={mode.typewriter} onClick={mode.toggleTypewriter} data-tip="Keep the current line in the middle" data-tip-keys={keys.typewriter}>
            Typewriter
          </button>
          <button onClick={() => mode.setFocus(false)} data-tip="Back to the full workspace" data-tip-keys="Esc">Exit focus</button>
        </div>
      )}
      <ChapterTabs />
      <header className="write-header">
        <div className="write-line">
          <input
            className="write-title"
            value={chapter.title}
            placeholder="Untitled chapter"
            onChange={(e) => updateChapter(chapter.id, { title: e.target.value })}
            aria-label="Chapter title"
          />
          <span className="write-aside">
            <CastStrip chapterId={chapter.id} compact />
            <span className="write-tools">
              <button className="icon-btn" onClick={mode.toggleFocus} aria-label="Focus mode" data-tip="Focus: just the page" data-tip-keys={keys.focus}>
                <Icon name="focus" size={17} />
              </button>
              <button
                className={reading === 'idle' ? 'icon-btn' : 'icon-btn toggle--on'}
                aria-pressed={reading !== 'idle'}
                aria-label="Listen"
                onClick={() => (reading === 'idle' ? void useReadAloudStore.getState().start() : useReadAloudStore.getState().stop())}
                data-tip={reading === 'idle' ? 'Listen: the selection, or from the cursor on' : 'Stop reading aloud'}
                data-tip-keys={reading === 'idle' ? keys.listen : undefined}
              >
                <Icon name="listen" size={17} />
              </button>
              {(comments.openCount > 0 || comments.resolvedCount > 0) && (
                <button
                  className={comments.shown ? 'icon-btn write-comments toggle--on' : 'icon-btn write-comments'}
                  aria-pressed={comments.shown}
                  aria-label={`Comments, ${comments.openCount} open`}
                  onClick={() => comments.set({ shown: !comments.shown })}
                  data-tip={comments.shown ? 'Hide the comments in the margin' : 'Show the comments in the margin'}
                >
                  <Icon name="comment" size={17} />
                  {comments.openCount > 0 && comments.openCount}
                </button>
              )}
              <button
                className="icon-btn"
                aria-haspopup="menu"
                aria-label="More for this chapter"
                data-tip="Point of view, mood, plot threads, snapshots"
                onClick={(e) => openMenuBelow(e.currentTarget, chapterHeaderMenu(chapter.id, e.currentTarget))}
              >
                <Icon name="more" size={17} />
              </button>
            </span>
          </span>
        </div>
        <div className="write-line write-line--under">
          <input
            className="write-synopsis"
            value={chapter.synopsis}
            placeholder={`One-line synopsis (${companion.name} reads this)`}
            onChange={(e) => updateChapter(chapter.id, { synopsis: e.target.value })}
            aria-label="Chapter synopsis"
          />
          {/* Each shows once it's set; until then it's in the ⋯ menu. */}
          <span className="write-meta">
            {hasPov && <PovButton chapterId={chapter.id} />}
            {!!chapter.threads?.length && <ThreadChips chapterId={chapter.id} compact />}
            {chapter.mood && (
              <button className="write-mood" aria-haspopup="menu" aria-label={`Mood: ${moodLabel(chapter.mood)}`} data-tip="Mood" onClick={(e) => openMenuBelow(e.currentTarget, moodMenu(chapter.id))}>
                {moodLabel(chapter.mood)}
              </button>
            )}
            <PassesButton chapterId={chapter.id} />
            <Select
              className="write-status"
              value={chapter.status}
              options={CHAPTER_STATUSES}
              onChange={(status) => updateChapter(chapter.id, { status })}
              ariaLabel="Chapter status"
            />
            <span data-tip={chapter.target ? `${Math.floor((chapter.wordCount / chapter.target) * 100)}% of the target (set in the outline)` : undefined}>
              {chapter.wordCount.toLocaleString()}{chapter.target ? ` / ${chapter.target.toLocaleString()}` : ''} words
            </span>
          </span>
        </div>
      </header>

      <EditsBar chapterId={chapter.id} />
      <div className="write-body">
        <div className="write-main">
          <div className="write-page" ref={pageRef}>
            <ChapterEditor key={chapter.id} chapter={chapter} />
          </div>
          {overview && <OverviewBar pageRef={pageRef} />}
          <ReadAloudBar />
        </div>
        {split && <SplitPane chapterId={chapter.id} />}
      </div>

      <footer className="write-footer">
        <button disabled={!prev} onClick={() => prev && openChapter(prev.id)} data-tip="Previous chapter" data-tip-keys={keys.prev}>
          ← {prev?.title ?? 'Start'}
        </button>
        <button disabled={!next} onClick={() => next && openChapter(next.id)} data-tip="Next chapter" data-tip-keys={keys.next}>
          {next?.title ?? 'End'} →
        </button>
      </footer>
    </div>
  )
}
