import { useEffect, useState } from 'react'
import type { Project } from '@/domain/types'
import { askConfirm, Dialog } from '@/ui'
import type { BackupInfo } from './backups'
import { useProjectStore } from './projectStore'
import { projectRepository } from './repository'
import { useRestoreStore } from './restoreStore'

type Listed = BackupInfo & { project: Project | null }

/** "Today, 14:30", "Yesterday, 09:05", or the date. */
function when(at: Date, now = new Date()): string {
  const time = at.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const days = Math.round((day(now) - day(at)) / 86_400_000)
  if (days === 0) return `Today, ${time}`
  if (days === 1) return `Yesterday, ${time}`
  return `${at.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: at.getFullYear() === now.getFullYear() ? undefined : 'numeric' })}, ${time}`
}

const words = (p: Project) => Object.values(p.chapters).reduce((sum, c) => sum + c.wordCount, 0)

/**
 * The project's backups, newest first, with what each holds; restore one in
 * place of what's open. Restoring is one undo step (Ctrl+Z puts things back),
 * and never touches pictures, the word log or the dictionary.
 */
export function RestoreDialog() {
  const { open, setOpen } = useRestoreStore()
  const location = useProjectStore((s) => s.location)
  const [list, setList] = useState<Listed[] | null>(null)
  const [chosen, setChosen] = useState<string | null>(null)

  useEffect(() => {
    if (!open || !location) return
    let live = true
    void projectRepository.listBackups(location).then(async (backups) => {
      const read = await Promise.all(
        backups.map(async (b) => ({ ...b, project: await projectRepository.readBackup(location, b.name).catch(() => null) })),
      )
      if (live) setList(read)
    })
    return () => {
      live = false
    }
  }, [open, location])

  if (!open) return null
  const close = () => {
    setOpen(false)
    setList(null)
    setChosen(null)
  }
  const picked = list?.find((b) => b.name === chosen)
  const restore = async () => {
    if (!picked?.project) return
    const ok = await askConfirm({
      title: 'Restore this backup?',
      message: `The book goes back to how it was ${when(picked.takenAt).toLowerCase()}. Ctrl+Z (Edit → Undo) brings back what's open now.`,
      confirmLabel: 'Restore',
    })
    if (!ok) return
    useProjectStore.getState().restoreBackup(picked.project)
    close()
  }

  return (
    <Dialog
      title="Restore a backup"
      width={520}
      onClose={close}
      actions={
        <>
          <button onClick={close}>Cancel</button>
          <button className="primary" disabled={!picked?.project} onClick={() => void restore()}>
            Restore
          </button>
        </>
      }
    >
      <p className="muted restore-note">Inkwell keeps a copy of the book every ten minutes or so while you work, and when you open it. The last ten are kept, in the project's backups folder.</p>
      {list === null && <p className="muted">Looking…</p>}
      {list?.length === 0 && <p className="muted">No backups yet: the first is made the next time the book saves.</p>}
      {list && list.length > 0 && (
        <ul className="restore-list" role="listbox" aria-label="Backups">
          {list.map((b) => (
            <li key={b.name}>
              <button
                role="option"
                aria-selected={chosen === b.name}
                className={chosen === b.name ? 'restore-item restore-item--on' : 'restore-item'}
                disabled={!b.project}
                onClick={() => setChosen(b.name)}
                onDoubleClick={() => {
                  setChosen(b.name)
                  void restore()
                }}
              >
                <span className="restore-when">{when(b.takenAt)}</span>
                <span className="restore-what">
                  {b.project
                    ? `${b.project.chapterOrder.length} chapters · ${words(b.project).toLocaleString()} words · ${Object.keys(b.project.codex).length} codex entries`
                    : "Can't be read"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  )
}
