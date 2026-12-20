import { useEffect, useMemo, useRef, useState } from 'react'
import {
  allowPath,
  crumbsOf,
  hasExtension,
  joinPath,
  listDrives,
  listFolder,
  makeFolder,
  nameProblem,
  parentOf,
  readChosenFile,
  usualPlaces,
  withExtension,
  type FolderEntry,
  type Place,
} from '@/lib/platform/fileSystem'
import { pickFile } from '@/lib/platform/pickFile'
import { systemFolderDialog, systemSaveDialog } from '@/lib/platform/systemDialogs'
import { Dialog } from '../dialog/Dialog'
import { Icon } from '../icons/Icon'
import { useFileBrowserStore, type BrowsedFile, type FolderNote, type OpenBrowse } from './fileBrowserStore'
import './fileBrowser.css'

/** Where the writer last was, per kind of browsing (Import keeps its old key). */
const lastKey = (kind: OpenBrowse['kind']) => (kind === 'file' ? 'inkwell:browse:last' : `inkwell:browse:last:${kind}`)
const remembered = (kind: OpenBrowse['kind']) => {
  try {
    return localStorage.getItem(lastKey(kind))
  } catch {
    return null
  }
}
const nameOf = (path: string) => crumbsOf(path).pop()?.label ?? path
const errorText = (err: unknown, fallback: string) => (typeof err === 'string' ? err : err instanceof Error ? err.message : fallback)

/** The themed file browser, when one is open (see `browseForFile`, `browseForFolder`, `browseForSave`). Mounted once in UiLayers. */
export function FileBrowser() {
  const request = useFileBrowserStore((s) => s.request)
  const seq = useFileBrowserStore((s) => s.seq)
  return request ? <Browser key={seq} request={request} /> : null
}

type Described = { state: 'reading' } | { state: 'ok'; text: string; file: BrowsedFile } | { state: 'bad'; text: string }

function Browser({ request }: { request: OpenBrowse }) {
  const close = useFileBrowserStore((s) => s.close)
  const kind = request.kind
  const [places, setPlaces] = useState<Place[]>([])
  const [drives, setDrives] = useState<Place[]>([])
  const [folder, setFolder] = useState<string | null>(null)
  const [entries, setEntries] = useState<FolderEntry[] | null>(null)
  const [reload, setReload] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [active, setActive] = useState(0)
  const [chosen, setChosen] = useState<FolderEntry | null>(null)
  // Import: what's in the chosen file.
  const [described, setDescribed] = useState<Described | null>(null)
  // Folders: what each holds (undefined while reading).
  const [notes, setNotes] = useState<ReadonlyMap<string, FolderNote | null>>(new Map())
  const [newFolder, setNewFolder] = useState<string | null>(null)
  const [newFolderError, setNewFolderError] = useState<string | null>(null)
  // Save: the file name, and the path it would replace once asked.
  const [name, setName] = useState(kind === 'save' ? request.fileName : '')
  const [replacing, setReplacing] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const listRef = useRef<HTMLUListElement>(null)

  // Start where the writer last was, else where the request says, else Documents, else home.
  useEffect(() => {
    void usualPlaces().then((found) => {
      const extra = request.places ?? []
      setPlaces([...extra, ...found.filter((p) => !extra.some((x) => x.path === p.path))])
      setFolder((f) => f ?? remembered(kind) ?? request.start ?? found.find((p) => p.label === 'Documents')?.path ?? found[0]?.path ?? null)
    })
    listDrives().then(setDrives, () => setDrives([]))
  }, [kind, request.places, request.start])

  /** Go to a folder: forget what was chosen in the last one; the effect below lists it. */
  const goTo = (path: string) => {
    if (path === folder) return
    setEntries(null)
    setError(null)
    setChosen(null)
    setDescribed(null)
    setNewFolder(null)
    setReplacing(null)
    setProblem(null)
    setActive(0)
    setFolder(path)
  }

  useEffect(() => {
    if (!folder) return
    let live = true
    listFolder(folder)
      .then((list) => live && setEntries(list))
      .catch(() => live && setError("Inkwell can't read this folder."))
    try {
      localStorage.setItem(lastKey(kind), folder)
    } catch {
      // storage unavailable: the browser just starts at the usual place next time
    }
    return () => {
      live = false
    }
  }, [folder, kind, reload])

  // Folders: read what each holds (projects get a mark), the open folder too.
  const describeFolder = kind === 'folder' ? request.describeFolder : undefined
  useEffect(() => {
    if (!describeFolder || !folder || !entries) return
    let live = true
    const paths = [folder, ...entries.filter((e) => e.isFolder).map((e) => e.path)].slice(0, 300)
    void (async () => {
      for (let i = 0; i < paths.length && live; i += 8) {
        const batch = paths.slice(i, i + 8)
        const found = await Promise.all(batch.map((p) => describeFolder(p).catch(() => null)))
        if (!live) return
        setNotes((m) => {
          const next = new Map(m)
          batch.forEach((p, j) => next.set(p, found[j]))
          return next
        })
      }
    })()
    return () => {
      live = false
    }
  }, [describeFolder, folder, entries])

  const shown = useMemo(() => {
    const all = entries ?? []
    if (kind === 'folder') return all.filter((e) => e.isFolder)
    const exts = kind === 'file' ? request.extensions : [request.extension]
    return all.filter((e) => e.isFolder || hasExtension(e.name, exts))
  }, [entries, kind, request])
  const hidden = kind === 'file' ? (entries?.length ?? 0) - shown.length : 0

  // ── Import: read the chosen file ──
  const choose = async (entry: FolderEntry) => {
    if (kind !== 'file') return
    setChosen(entry)
    setDescribed({ state: 'reading' })
    try {
      const file = { name: entry.name, path: entry.path, bytes: await readChosenFile(entry.path) }
      const text = request.describe ? await request.describe(file) : `${Math.max(1, Math.round(file.bytes.length / 1024)).toLocaleString()} KB`
      setDescribed({ state: 'ok', text, file })
    } catch (err) {
      setDescribed({ state: 'bad', text: err instanceof Error ? err.message : "Inkwell couldn't read that file." })
    }
  }

  // ── Folders: the chosen folder, else the open one ──
  const target = kind === 'folder' ? (chosen?.isFolder ? chosen.path : folder) : null
  const targetNote = target ? notes.get(target) : undefined
  const targetProblem = kind === 'folder' && target && request.check && targetNote !== undefined ? request.check(target, targetNote) : null
  const targetReady = kind === 'folder' && !!target && (!request.check || targetNote !== undefined) && !targetProblem

  // ── Save: the full path, and whether it replaces something ──
  const saveName = kind === 'save' ? withExtension(name, request.extension) : ''
  const existing = kind === 'save' && entries?.find((e) => !e.isFolder && e.name.toLowerCase() === saveName.toLowerCase())

  /** Let Inkwell use what was chosen, then answer. Shows why when it can't. */
  const grantAndClose = async (path: string, as: 'folder' | 'file') => {
    setBusy(true)
    try {
      await allowPath(path, as)
      close(path)
    } catch (err) {
      setProblem(errorText(err, "Inkwell can't use that place."))
      setBusy(false)
    }
  }

  const chooseFolder = (path: string) => {
    if (kind !== 'folder') return
    const note = notes.get(path)
    const why = request.check ? (note === undefined ? 'Still reading this folder…' : request.check(path, note)) : null
    if (why) setProblem(why)
    else void grantAndClose(path, 'folder')
  }

  const save = (typed = name) => {
    if (kind !== 'save' || !folder) return
    const why = nameProblem(typed)
    if (why) return setProblem(why)
    const full = withExtension(typed, request.extension)
    const there = entries?.find((e) => !e.isFolder && e.name.toLowerCase() === full.toLowerCase())
    const path = there ? there.path : joinPath(folder, full)
    if (there && replacing !== path) {
      setReplacing(path)
      return
    }
    void grantAndClose(path, 'file')
  }

  const confirm = () => {
    if (kind === 'file' && described?.state === 'ok') close(described.file)
    else if (kind === 'folder' && target) chooseFolder(target)
    else if (kind === 'save') save()
  }

  /** Double-click or Enter on a row. */
  const openEntry = (entry: FolderEntry) => {
    if (entry.isFolder) {
      if (kind === 'folder' && request.chooseMarked && notes.get(entry.path)) chooseFolder(entry.path)
      else goTo(entry.path)
    } else if (kind === 'file') {
      if (described?.state === 'ok' && chosen?.path === entry.path) close(described.file)
      else void choose(entry)
    } else if (kind === 'save') {
      setName(entry.name)
      save(entry.name)
    }
  }

  /** A single click on a row. */
  const clickEntry = (entry: FolderEntry, i: number) => {
    setActive(i)
    setProblem(null)
    if (kind === 'folder') setChosen(chosen?.path === entry.path ? null : entry)
    else if (entry.isFolder) goTo(entry.path)
    else if (kind === 'file') void choose(entry)
    else {
      setChosen(entry)
      setName(entry.name)
      setReplacing(null)
    }
  }

  const up = () => {
    const p = folder && parentOf(folder)
    if (p) goTo(p)
  }

  const makeNewFolder = async () => {
    const wanted = (newFolder ?? '').trim()
    if (!folder || !wanted) return setNewFolder(null)
    const why = nameProblem(wanted)
    if (why) return setNewFolderError(why)
    const path = joinPath(folder, wanted)
    try {
      await makeFolder(path)
      setNewFolder(null)
      setNewFolderError(null)
      if (kind === 'save') goTo(path)
      else {
        setChosen({ name: wanted, path, isFolder: true })
        setReload((n) => n + 1)
      }
    } catch (err) {
      setNewFolderError(errorText(err, "Inkwell couldn't make that folder."))
    }
  }

  const systemDialog = async () => {
    if (kind === 'file') {
      const f = await pickFile({ title: request.title, filterName: request.filterName, extensions: [...request.extensions] })
      if (f) close({ ...f, path: '' })
    } else if (kind === 'folder') {
      const path = await systemFolderDialog(request.title)
      if (path) close(path)
    } else {
      const path = await systemSaveDialog(saveName || request.fileName, request.filterName, request.extension)
      if (path) close(path)
    }
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    // Typing a name: the field keeps its keys.
    if (e.target instanceof HTMLInputElement) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const next = Math.max(0, Math.min(shown.length - 1, active + (e.key === 'ArrowDown' ? 1 : -1)))
      setActive(next)
      const entry = shown[next]
      if (entry && kind === 'folder') setChosen(entry)
      else if (entry && !entry.isFolder && kind === 'file') void choose(entry)
      listRef.current?.querySelectorAll('.fb-entry')[next]?.scrollIntoView({ block: 'nearest' })
    } else if (e.key === 'Enter' && shown[active]) {
      e.preventDefault()
      openEntry(shown[active])
    } else if (e.key === 'Backspace') {
      e.preventDefault()
      up()
    }
  }

  const ready = kind === 'file' ? described?.state === 'ok' : kind === 'folder' ? targetReady : !!folder && name.trim() !== ''
  const confirmLabel = kind === 'save' && replacing ? 'Replace' : (request.confirmLabel ?? (kind === 'file' ? 'Open' : kind === 'folder' ? 'Choose' : 'Save'))
  const empty = kind === 'folder' ? 'No folders here.' : kind === 'save' ? 'Nothing here yet.' : 'Nothing here to open.'

  return (
    <Dialog
      title={request.title}
      width={780}
      onClose={() => close(null)}
      actions={
        <>
          <button className="fb-system" onClick={() => void systemDialog()} data-tip="Your system's own file dialog, if you'd rather">
            Use the system dialog…
          </button>
          <span className="fb-spacer" />
          <button onClick={() => close(null)}>Cancel</button>
          <button className={replacing ? 'primary danger-fill' : 'primary'} disabled={!ready || busy} onClick={confirm}>
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="fb" onKeyDown={onKeyDown}>
        <nav className="fb-places" aria-label="Places">
          {places.map((p) => (
            <button key={p.path} className={folder === p.path ? 'fb-place fb-place--on' : 'fb-place'} onClick={() => goTo(p.path)}>
              <Icon name="folder" size={15} />
              {p.label}
            </button>
          ))}
          {drives.length > 0 && <span className="fb-places-head">Drives</span>}
          {drives.map((d) => (
            <button key={d.path} className={folder === d.path ? 'fb-place fb-place--on' : 'fb-place'} onClick={() => goTo(d.path)}>
              <Icon name="drive" size={15} />
              {d.label}
            </button>
          ))}
        </nav>
        <div className="fb-main">
          <div className="fb-crumbs">
            <button className="icon-btn" onClick={up} disabled={!folder || !parentOf(folder)} aria-label="Up a folder" data-tip="Up a folder" data-tip-keys="Backspace">
              <Icon name="arrowUp" size={14} />
            </button>
            <div className="fb-path">
              {folder &&
                crumbsOf(folder).map((c, i, all) => (
                  <span key={c.path} className="fb-crumb">
                    <button onClick={() => goTo(c.path)} disabled={i === all.length - 1}>
                      {c.label}
                    </button>
                    {i < all.length - 1 && <span className="fb-sep">›</span>}
                  </span>
                ))}
            </div>
            {kind !== 'file' && (
              <button
                className="icon-btn"
                onClick={() => {
                  setNewFolder('')
                  setNewFolderError(null)
                }}
                disabled={!folder || newFolder !== null}
                aria-label="New folder"
                data-tip="New folder"
              >
                <Icon name="folderPlus" size={15} />
              </button>
            )}
          </div>
          <ul ref={listRef} className="fb-list" role="listbox" aria-label={kind === 'folder' ? 'Folders' : 'Files and folders'} tabIndex={0}>
            {newFolder !== null && (
              <li className="fb-new">
                <Icon name="folderPlus" size={15} />
                <input
                  autoFocus
                  value={newFolder}
                  placeholder="New folder's name"
                  aria-label="New folder's name"
                  spellCheck={false}
                  onChange={(e) => {
                    setNewFolder(e.target.value)
                    setNewFolderError(null)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      void makeNewFolder()
                    } else if (e.key === 'Escape') {
                      e.preventDefault()
                      e.stopPropagation()
                      setNewFolder(null)
                    }
                  }}
                  onBlur={() => !newFolder?.trim() && setNewFolder(null)}
                />
                {newFolderError && <span className="fb-new-error">{newFolderError}</span>}
              </li>
            )}
            {error && <li className="fb-note">{error}</li>}
            {!error && entries === null && <li className="fb-note">Looking…</li>}
            {!error && entries !== null && shown.length === 0 && newFolder === null && <li className="fb-note">{empty}</li>}
            {shown.map((e, i) => {
              const note = e.isFolder ? notes.get(e.path) : null
              return (
                <li
                  key={e.path}
                  role="option"
                  aria-selected={chosen?.path === e.path}
                  className={[
                    'fb-entry',
                    e.isFolder && 'fb-entry--folder',
                    note && 'fb-entry--marked',
                    chosen?.path === e.path && 'fb-entry--chosen',
                    i === active && 'fb-entry--active',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => clickEntry(e, i)}
                  onDoubleClick={() => (kind === 'file' && e.isFolder ? undefined : openEntry(e))}
                >
                  <Icon name={note ? 'chapters' : e.isFolder ? 'folder' : 'file'} size={15} />
                  <span className="fb-name">{e.name}</span>
                  {note && <span className="fb-mark">{note.text}</span>}
                </li>
              )
            })}
          </ul>
          <div className="fb-foot">
            {hidden > 0 && kind === 'file' && (
              <span className="fb-hidden">
                {hidden} other {hidden === 1 ? 'file' : 'files'} here can't be opened ({request.extensions.map((x) => `.${x}`).join(', ')} only)
              </span>
            )}
          </div>

          {kind === 'file' && (
            <div className={`fb-preview fb-preview--${described?.state ?? 'none'}`} aria-live="polite">
              {!chosen && <span className="fb-preview-hint">Pick a file to see what's in it.</span>}
              {chosen && (
                <>
                  <Icon name="file" size={16} />
                  <span className="fb-preview-name">{chosen.name}</span>
                  <span className="fb-preview-text">{described?.state === 'reading' ? 'Reading…' : described?.text}</span>
                </>
              )}
            </div>
          )}

          {kind === 'folder' && (
            <div className={`fb-preview fb-preview--${problem || targetProblem ? 'bad' : 'ok'}`} aria-live="polite">
              {target ? (
                <>
                  <Icon name={targetNote ? 'chapters' : 'folder'} size={16} />
                  <span className="fb-preview-name">{nameOf(target)}</span>
                  <span className="fb-preview-text">{problem ?? targetProblem ?? (targetNote === undefined && request.check ? 'Reading…' : (targetNote?.text ?? (chosen ? '' : 'This folder')))}</span>
                </>
              ) : (
                <span className="fb-preview-hint">Pick a folder.</span>
              )}
            </div>
          )}

          {kind === 'save' && (
            <div className={`fb-save${replacing || problem ? ' fb-save--warn' : ''}`}>
              <label className="fb-save-row">
                <span className="fb-save-label">Name</span>
                <input
                  className="fb-save-name"
                  value={name}
                  spellCheck={false}
                  autoFocus
                  onFocus={(e) => {
                    // Select the name without its extension, like the system dialog.
                    const dot = e.currentTarget.value.lastIndexOf('.')
                    e.currentTarget.setSelectionRange(0, dot > 0 ? dot : e.currentTarget.value.length)
                  }}
                  onChange={(e) => {
                    setName(e.target.value)
                    setReplacing(null)
                    setProblem(null)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      save()
                    }
                  }}
                />
                <span className="fb-save-type">{request.filterName} (.{request.extension})</span>
              </label>
              <p className="fb-save-note" aria-live="polite">
                {problem ??
                  (replacing
                    ? `“${existing ? existing.name : saveName}” is already here. Replace it?`
                    : folder
                      ? `Saves to ${nameOf(folder)} as ${saveName || '…'}`
                      : '')}
              </p>
            </div>
          )}
        </div>
      </div>
    </Dialog>
  )
}
