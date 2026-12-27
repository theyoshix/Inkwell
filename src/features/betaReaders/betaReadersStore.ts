import { saveFile } from '@/ui'
/**
 * Beta readers: send them a copy of the book they can comment on but not
 * change, and bring their comments back onto the prose. The copy is a Word
 * document locked for comments only, with each chapter's title bookmarked so
 * the comments find their chapter again even if it was renamed or moved.
 */
import type { JSONContent } from '@tiptap/react'
import { create } from 'zustand'
import type { Id } from '@/domain/types'
import { READER_PREFIX } from '@/features/comments/commentMark'
import { collectComments } from '@/features/comments/comments'
import { buildManuscript } from '@/features/export/manuscript'
import { READING_COPY } from '@/features/export/options'
import { useProjectStore } from '@/features/project/projectStore'
import { putChapterText, useSnapshotStore } from '@/features/snapshots/snapshotStore'
import { chapterDoc } from '@/features/search/searchProject'
import { browseForFile } from '@/ui/files/fileBrowserStore'
import { placeComments, withComments, type PlacedComments } from './placeComments'
import { readReturnedDocx, type ReturnedComment, type ReturnedFile } from './readReturned'

/** A returned copy, read and placed, waiting for the writer to add its comments. */
export interface PendingComments {
  fileName: string
  file: ReturnedFile
  placed: PlacedComments
}

interface BetaReadersState {
  /** The Beta readers dialog is open. */
  open: boolean
  /** The returned copy being looked at, if one was chosen. */
  pending: PendingComments | null
  show: () => void
  close: () => void
}

/** The Beta readers dialog's state (BetaReadersDialog.tsx shows it). */
export const useBetaReadersStore = create<BetaReadersState>()((set) => ({
  open: false,
  pending: null,
  show: () => set({ open: true }),
  close: () => set({ open: false, pending: null }),
}))

/** The label of the snapshot taken of each chapter before comments are added. */
export const BEFORE_COMMENTS = 'Before beta readers’ comments'

/** "Sam and Jo", "Sam, Jo and Ana". */
export function namesOf(names: string[]): string {
  return names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

/** The readers who wrote comments, in the order they first appear. */
export const readersIn = (file: ReturnedFile) => [...new Set(file.comments.map((c) => c.author))]

/**
 * Save the readers' copy: the whole book in Word, locked so readers can only
 * comment.
 * @returns Where it was saved, or null if cancelled.
 */
export async function saveReadersCopy(): Promise<string | null> {
  const project = useProjectStore.getState().project
  const m = buildManuscript(project, { includeTitles: true, notes: 'foot' })
  const { toDocx } = await import('@/features/export/writers/docx')
  const file = await toDocx(m, READING_COPY, { forReaders: true })
  return saveFile({ ...file, fileName: `${project.title.trim() || 'Untitled'} (for readers).docx`, filterName: 'Word document', extension: 'docx' })
}

/** Read a returned copy and work out where its comments go. */
export function readReturnedCopy(bytes: Uint8Array, fileName: string): PendingComments {
  const file = readReturnedDocx(bytes, fileName)
  return { fileName, file, placed: placeComments(useProjectStore.getState().project, file) }
}

/**
 * Choose a returned copy; its comments wait in `pending` until they're added.
 * @returns Whether one was chosen.
 */
export async function chooseReturnedCopy(): Promise<boolean> {
  const chosen = await browseForFile({
    title: 'Bring back readers’ comments',
    extensions: ['docx'],
    filterName: 'Word documents',
    confirmLabel: 'Read comments',
    describe: (f) => {
      const file = readReturnedDocx(f.bytes, f.name)
      const n = file.comments.length
      if (!n) throw new Error('No comments in this document.')
      return `${n === 1 ? '1 comment' : `${n.toLocaleString()} comments`} from ${namesOf(readersIn(file))}`
    },
  })
  if (!chosen) return false
  useBetaReadersStore.setState({ pending: readReturnedCopy(chosen.bytes, chosen.name) })
  return true
}

/** Whether a comment is already on a chapter, from bringing the same file back before. */
function hasComment(content: JSONContent, { author, text, date }: ReturnedComment): boolean {
  // Without a time there's no telling it from another that says the same.
  if (!date || Number.isNaN(Date.parse(date))) return false
  const created = new Date(date).toISOString()
  const doc = chapterDoc(content)
  return !!doc && collectComments(doc).some((c) => c.author === `${READER_PREFIX}${author}` && c.created === created && c.text.endsWith(text))
}

/**
 * Add the waiting comments to the prose, each chapter snapshotted first.
 * Comments that couldn't be placed are left out.
 * @returns How many were added.
 */
export async function addReaderComments(): Promise<number> {
  const pending = useBetaReadersStore.getState().pending
  if (!pending) return 0
  const n = await addReturnedComments(pending.file, BEFORE_COMMENTS)
  useBetaReadersStore.setState({ pending: null })
  await useProjectStore.getState().saveNow()
  return n
}

/**
 * Add a returned copy's comments to the prose, leaving out any it already has.
 * @param label What the snapshot taken of each chapter first is called.
 * @returns How many were added.
 */
export async function addReturnedComments(file: ReturnedFile, label: string): Promise<number> {
  // Placed against the book as it is now, in case it changed since the file was read.
  const { project } = useProjectStore.getState()
  const placed = placeComments(project, file).placed.filter((p) => !hasComment(project.chapters[p.chapterId].content, p.comment))
  const byChapter = new Map<Id, typeof placed>()
  for (const p of placed) byChapter.set(p.chapterId, [...(byChapter.get(p.chapterId) ?? []), p])
  const now = new Date()
  for (const [chapterId, placements] of byChapter) {
    await useSnapshotStore.getState().take(chapterId, label)
    const chapter = useProjectStore.getState().project.chapters[chapterId]
    if (chapter) putChapterText(chapterId, withComments(chapter.content, placements, now))
  }
  return placed.length
}
