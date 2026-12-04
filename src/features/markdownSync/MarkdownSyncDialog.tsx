import { useState } from 'react'
import type { JSONContent } from '@tiptap/react'
import { useProjectStore } from '@/features/project/projectStore'
import { countWords, docToText } from '@/lib/text/words'
import { Dialog, Switch } from '@/ui'
import { markdownToChapter } from './markdown'
import { bringInMarkdown, keepInkwellText, setMarkdownSync, useMarkdownSyncStore } from './markdownSyncStore'
import type { ChangedFile } from './syncPlan'
import './markdownSync.css'

/** Why something failed, in words. */
const reason = (err: unknown) => (err instanceof Error ? err.message : String(err))

/** How many comments a chapter's text has (they stay only in Inkwell's version). */
function commentsIn(content: JSONContent): number {
  const ids = new Set<string>()
  const walk = (node: JSONContent) => {
    for (const mark of node.marks ?? []) if (mark.type === 'comment' && mark.attrs?.id) ids.add(String(mark.attrs.id))
    for (const child of node.content ?? []) walk(child)
  }
  walk(content)
  return ids.size
}

/**
 * File → Markdown folder…: keep every chapter as a Markdown file in the
 * project's folder, and settle the files changed in another editor.
 */
export function MarkdownSyncDialog() {
  const open = useMarkdownSyncStore((s) => s.open)
  const close = useMarkdownSyncStore((s) => s.close)
  const on = useProjectStore((s) => !!s.project.markdownSync)
  const hasFolder = useProjectStore((s) => s.location !== null)
  const { syncing, error, changed, files, where } = useMarkdownSyncStore()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState('')
  if (!open) return null

  const run = async (work: () => Promise<void>) => {
    setBusy(true)
    setFailed('')
    try {
      await work()
    } catch (err) {
      setFailed(reason(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog title="Markdown folder" onClose={close} width={540} actions={<button className="primary" onClick={close}>Done</button>}>
      <div className="md-sync">
        <p className="md-sync-note muted">
          Keep every chapter as a Markdown file too, for other editors or for version control such as git. Inkwell writes them again each time it saves, in a
          folder called “markdown” inside the project’s folder.
        </p>
        <Switch label="Keep a Markdown copy of every chapter" checked={on} disabled={busy || (!hasFolder && !on)} onChange={(next) => void run(() => setMarkdownSync(next))} />
        {!hasFolder && <p className="md-sync-note">Save the project in a folder first (File → Save as…).</p>}

        {on && hasFolder && (
          <p className="md-sync-status" role="status">
            {syncing
              ? 'Writing…'
              : error
                ? ''
                : `${files === 1 ? '1 file' : `${files.toLocaleString()} files`}, ${changed.length ? `${changed.length} changed elsewhere` : 'up to date'}`}
            {where && !error && <span className="muted"> · {where}</span>}
          </p>
        )}
        {(error || failed) && (
          <p className="new-project-error" role="alert">
            {failed || error}
          </p>
        )}

        {on && changed.length > 0 && (
          <section aria-label="Changed in another editor">
            <h3 className="md-sync-head">Changed in another editor</h3>
            <p className="md-sync-note muted">Inkwell leaves these files as they are until you choose.</p>
            <ul className="md-sync-changed">
              {changed.map((file) => (
                <ChangedRow key={file.name} file={file} busy={busy} run={run} />
              ))}
            </ul>
          </section>
        )}

        {!on && <p className="md-sync-note muted">Turning it off leaves any files already written where they are.</p>}
        <p className="md-sync-note muted">
          Each file holds the chapter’s title, status, synopsis and text: italics and bold, headings, lists, scene breaks (* * *) and notes (as footnotes).
          Comments stay in Inkwell.
        </p>
      </div>
    </Dialog>
  )
}

/** One file changed elsewhere: how it differs, and the two ways to settle it. */
function ChangedRow({ file, busy, run }: { file: ChangedFile; busy: boolean; run: (work: () => Promise<void>) => Promise<void> }) {
  const chapter = useProjectStore((s) => s.project.chapters[file.chapterId])
  const index = useProjectStore((s) => s.project.chapterOrder.indexOf(file.chapterId))
  if (!chapter) return null
  const there = countWords(docToText(markdownToChapter(file.text, chapter.content).content))
  const comments = commentsIn(chapter.content)
  return (
    <li className="md-sync-file">
      <span className="md-sync-file-text">
        <span className="md-sync-file-title">
          Ch {index + 1}: {chapter.title || 'Untitled chapter'}
        </span>
        <span className="muted">
          {file.name} · {there.toLocaleString()} words there, {chapter.wordCount.toLocaleString()} here
        </span>
        {comments > 0 && (
          <span className="muted">
            Bringing it in drops {comments === 1 ? 'its comment' : `its ${comments} comments`} (the snapshot keeps {comments === 1 ? 'it' : 'them'}).
          </span>
        )}
      </span>
      <span className="md-sync-file-actions">
        <button
          className="primary"
          disabled={busy}
          data-tip="Use the file's text here (Inkwell's is kept as a snapshot first)"
          onClick={() => void run(() => bringInMarkdown(file.chapterId))}
        >
          Bring it in
        </button>
        <button disabled={busy} data-tip="Write Inkwell's text over the file" onClick={() => void run(() => keepInkwellText(file.chapterId))}>
          Keep Inkwell’s
        </button>
      </span>
    </li>
  )
}

/** The binder's quiet line when chapter files were changed in another editor. */
export function MarkdownChangedLine() {
  const count = useMarkdownSyncStore((s) => s.changed.length)
  const on = useProjectStore((s) => !!s.project.markdownSync)
  if (!on || !count) return null
  return (
    <button className="binder-markdown" onClick={useMarkdownSyncStore.getState().show} data-tip="Bring the edits in, or keep Inkwell's text">
      {count === 1 ? 'A chapter was changed in Markdown' : `${count} chapters were changed in Markdown`}
    </button>
  )
}
