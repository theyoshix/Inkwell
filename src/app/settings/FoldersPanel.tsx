import { useEffect, useState } from 'react'
import { useProjectStore } from '@/features/project/projectStore'
import { canBrowse, forgetGrants, listGrants, type Grant } from '@/lib/platform/fileSystem'
import { askConfirm } from '@/ui'
import { grantInUse } from './grants'
import '@/features/memory/memory.css'

/**
 * Settings → Writing → Folders Inkwell can open: every folder and file
 * chosen in the file browser or a system dialog (kept across restarts), each
 * to forget. The open project's folder can't be forgotten while it's open.
 */
export function FoldersPanel() {
  const location = useProjectStore((s) => s.location)
  const [grants, setGrants] = useState<Grant[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const reload = () => void listGrants().then(setGrants, (e: unknown) => setError(String(e)))
  useEffect(reload, [])

  if (!canBrowse) return <p className="muted settings-note">Only in the desktop app.</p>
  if (!grants) return <p className="muted settings-note">{error ?? 'Reading…'}</p>

  const free = grants.filter((g) => !grantInUse(g, location))
  const forget = async (list: Grant[], what: string) => {
    const ok = await askConfirm({
      title: `Forget ${what}?`,
      message: "Inkwell can't open or save there again until you choose it in the file browser. Your files stay where they are.",
      confirmLabel: 'Forget',
    })
    if (!ok) return
    try {
      await forgetGrants(list)
      reload()
    } catch (e) {
      setError(String(e))
    }
  }

  return (
    <div className="memory-settings">
      {grants.length === 0 ? (
        <p className="muted memory-empty">None yet: only Inkwell's own folder in Documents.</p>
      ) : (
        <ul className="grant-list">
          {grants.map((g) => {
            const inUse = grantInUse(g, location)
            return (
              <li key={g.path} className="memory-item">
                <span className="memory-text">
                  {g.path}
                  {!g.folder && <span className="muted"> (file)</span>}
                </span>
                <button
                  className="icon-btn"
                  disabled={inUse}
                  data-tip={inUse ? 'The open project is here' : 'Forget it'}
                  aria-label={`Forget ${g.path}`}
                  onClick={() => void forget([g], g.folder ? 'this folder' : 'this file')}
                >
                  ×
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {error && <p className="muted memory-empty">{error}</p>}
      {free.length > 1 && (
        <div className="memory-foot">
          <button onClick={() => void forget(free, `all ${free.length}`)}>Forget all but the open project</button>
        </div>
      )}
    </div>
  )
}
