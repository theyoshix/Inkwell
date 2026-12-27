/**
 * What the writer can do with an editor's changes: send a copy out, bring the
 * changes back, and accept or reject them, one at a time or together.
 */
import type { Editor } from '@tiptap/react'
import type { Node as PMNode } from '@tiptap/pm/model'
import { closeHistory } from '@tiptap/pm/history'
import type { EditorEdit, Id } from '@/domain/types'
import { addReturnedComments } from '@/features/betaReaders/betaReadersStore'
import { textBlocks } from '@/features/betaReaders/locate'
import { readReturnedDocx } from '@/features/betaReaders/readReturned'
import { editorBridge } from '@/features/editor/editorBridge'
import { buildManuscript } from '@/features/export/manuscript'
import { loadDocxOptions } from '@/features/export/options'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { putChapterText, useSnapshotStore } from '@/features/snapshots/snapshotStore'
import { saveFile } from '@/ui'
import { browseForFile } from '@/ui/files/fileBrowserStore'
import { applyEdit, placedInOrder, withEdits } from './applyEdit'
import { placedEdits, REVIEW, showEdits } from './editsExtension'
import { findEdit } from './findEdit'
import { decided, editsFor, waiting, waitingByChapter } from './review'
import { useReviewStore } from './reviewStore'

/** The label of the snapshots taken before many changes are accepted at once. */
export const BEFORE_EDITS = 'Before your editor’s changes'

const project = () => useProjectStore.getState().project

/** Save a Word copy of the whole book for an editor, with Track Changes already on. Null when cancelled, else where it went. */
export async function saveEditorCopy(): Promise<string | null> {
  const m = buildManuscript(project(), { includeTitles: true, notes: 'foot' })
  const { toDocx } = await import('@/features/export/writers/docx')
  const file = await toDocx(m, loadDocxOptions(), { forEditor: true })
  return saveFile({ ...file, fileName: `${project().title.trim() || 'Untitled'} (for editing).docx`, filterName: 'Word document', extension: 'docx' })
}

/** Choose the file an editor sent back; it waits in the window until the review is started. */
export async function chooseEditedCopy(): Promise<void> {
  const read = (f: { bytes: Uint8Array; name: string }) => {
    const file = readReturnedDocx(f.bytes, f.name)
    if (!file.edits.length && !file.comments.length) throw new Error('No tracked changes or comments in this document.')
    return file
  }
  const chosen = await browseForFile({
    title: 'Bring back your editor’s changes',
    extensions: ['docx'],
    filterName: 'Word documents',
    confirmLabel: 'Read changes',
    describe: (f) => {
      const { edits, comments } = read(f)
      return [edits.length && (edits.length === 1 ? '1 change' : `${edits.length.toLocaleString()} changes`), comments.length && (comments.length === 1 ? '1 comment' : `${comments.length.toLocaleString()} comments`)].filter(Boolean).join(', ')
    },
  })
  if (chosen) useReviewStore.setState({ pending: { fileName: chosen.name, file: read(chosen) } })
}

/** Take the waiting file's changes into the review and its comments into the margins, and open the first chapter with changes. */
export async function startReview(): Promise<void> {
  const { pending } = useReviewStore.getState()
  if (!pending) return
  const { edits } = editsFor(project(), pending.file)
  await addReturnedComments(pending.file, BEFORE_EDITS)
  // In the book's order, whatever order the file has the chapters in.
  const order = new Map(project().chapterOrder.map((id, i) => [id, i]))
  const all = [...(project().editorEdits ?? []), ...edits].sort((a, b) => (order.get(a.chapterId) ?? Infinity) - (order.get(b.chapterId) ?? Infinity))
  useProjectStore.getState().setEditorEdits(all)
  useReviewStore.getState().close()
  const [first] = waitingByChapter(project())
  if (first) reviewChapter(first.chapterId)
  await useProjectStore.getState().saveNow()
}

/** Open a chapter at its first change. */
export function reviewChapter(chapterId: Id) {
  useReviewStore.setState({ activeId: 'first', last: null })
  useWorkspaceStore.getState().openChapter(chapterId)
}

/** Show the chapter's waiting changes in the editor, each where its words are now. */
export function placeWaiting(editor: Editor, edits: readonly EditorEdit[]) {
  const blocks = edits.length ? textBlocks(editor.state.doc, true) : []
  showEdits(editor, placedInOrder(edits.flatMap((e) => {
    const range = findEdit(blocks, e)
    return range ? [{ id: e.id, insert: e.insert, ...range }] : []
  })))
}

/** Record a decision on some changes, or (no `status`) take it back. */
function decide(ids: Id[], status?: EditorEdit['status']) {
  useProjectStore.getState().setEditorEdits(decided(project().editorEdits ?? [], ids, status))
}

/** The page just before and after changes were accepted, to tell when undo or redo goes back to either. */
const acceptances = new WeakMap<Editor, { ids: Id[]; before: PMNode; after: PMNode }[]>()

/** Accept changes showing in the open chapter, as one undo step. */
export function acceptEdits(editor: Editor, ids: readonly Id[]) {
  const wanted = new Set(ids)
  const items = placedEdits(editor.state).filter((e) => wanted.has(e.id))
  if (!items.length) return
  const before = editor.state.doc
  const tr = closeHistory(editor.state.tr)
  // Last first, so the places before it stay put.
  for (const item of [...items].reverse()) applyEdit(tr, item, item.insert)
  editor.view.dispatch(tr.setMeta(REVIEW, true))
  const done = items.map((e) => e.id)
  acceptances.set(editor, [...(acceptances.get(editor) ?? []), { ids: done, before, after: editor.state.doc }])
  decide(done, 'accepted')
  useReviewStore.setState({ last: { ids: done, accepted: true } })
}

/** Leave the text as it is, and be done with a change. */
export function rejectEdits(ids: Id[]) {
  decide(ids, 'rejected')
  useReviewStore.setState({ last: { ids, accepted: false } })
}

/** Take back the last decision. */
export function takeBack(editor: Editor) {
  const { last } = useReviewStore.getState()
  if (!last) return
  if (last.accepted) editor.commands.undo()
  else decide(last.ids)
  useReviewStore.setState({ last: null, activeId: last.ids[0] })
}

/** After any change to the page: undoing an accepted change puts it back in the review, and redoing it takes it out. */
export function followHistory(editor: Editor, tr: { docChanged: boolean; getMeta: (key: string) => unknown }) {
  if (!tr.docChanged || tr.getMeta(REVIEW)) return
  if (useReviewStore.getState().last) useReviewStore.setState({ last: null })
  const history = tr.getMeta('history$') as { redo: boolean } | undefined
  if (!history) return
  const { doc } = editor.state
  const hit = (acceptances.get(editor) ?? []).find((a) => doc.eq(history.redo ? a.after : a.before))
  if (hit) decide(hit.ids, history.redo ? 'accepted' : undefined)
}

/**
 * Accept every waiting change in the book, each chapter snapshotted first.
 * @returns how many were made; the ones whose words weren't found still wait.
 */
export async function acceptWholeBook(): Promise<number> {
  let made = 0
  for (const { chapterId } of waitingByChapter(project())) {
    await useSnapshotStore.getState().take(chapterId, BEFORE_EDITS)
    const edits = waiting(project(), chapterId)
    const chapter = project().chapters[chapterId]
    if (!chapter) continue
    const ws = useWorkspaceStore.getState()
    const editor = ws.view === 'write' && ws.activeChapterId === chapterId ? editorBridge.get() : null
    if (editor) {
      placeWaiting(editor, edits)
      const ids = placedEdits(editor.state).map((e) => e.id)
      acceptEdits(editor, ids)
      made += ids.length
    } else {
      const done = withEdits(chapter.content, edits)
      if (!done.made.length) continue
      putChapterText(chapterId, done.content)
      decide(done.made, 'accepted')
      made += done.made.length
    }
  }
  useReviewStore.setState({ last: null })
  await useProjectStore.getState().saveNow()
  return made
}

/** End the review: what's still waiting is let go. The text stays as it is. */
export function finishReview() {
  useProjectStore.getState().setEditorEdits([])
  useReviewStore.setState({ activeId: null, last: null })
}
