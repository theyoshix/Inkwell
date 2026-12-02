import { useEffect, useMemo, useRef, useState } from 'react'
import { crumbsOf, hasExtension, listFolder, parentOf, readFileBytes, usualPlaces, type FolderEntry, type Place } from '@/lib/platform/fileSystem'
import { pickFile } from '@/lib/platform/pickFile'
import { Dialog } from '../dialog/Dialog'
import { Icon } from '../icons/Icon'
import { useFileBrowserStore, type BrowsedFile, type BrowseRequest } from './fileBrowserStore'
import './fileBrowser.css'

const LAST_KEY = 'inkwell:browse:last'
const remembered = () => {
  try {
    return localStorage.getItem(LAST_KEY)
  } catch {
    return null
  }
}

/** The themed file browser, when one is open (see `browseForFile`). Mounted once in UiLayers. */
export function FileBrowser() {
  const request = useFileBrowserStore((s) => s.request)
  return request ? <Browser key={request.title} request={request} /> : null
}

type Described = { state: 'reading' } | { state: 'ok'; text: string; file: BrowsedFile } | { state: 'bad'; text: string }

function Browser({ request }: { request: BrowseRequest }) {
  const close = useFileBrowserStore((s) => s.close)
  const [places, setPlaces] = useState<Place[]>([])
  const [folder, setFolder] = useState<string | null>(null)
  const [entries, setEntries] = useState<FolderEntry[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [active, setActive] = useState(0)
  const [chosen, setChosen] = useState<FolderEntry | null>(null)
  const [described, setDescribed] = useState<Described | null>(null)
  const listRef = useRef<HTMLUListElement>(null)

  // Start where the writer last was, else Documents, else home.
  useEffect(() => {
    void usualPlaces().then((found) => {
      setPlaces(found)
      setFolder((f) => f ?? remembered() ?? found.find((p) => p.label === 'Documents')?.path ?? found[0]?.path ?? null)
    })
  }, [])

  /** Go to a folder: forget what was chosen in the last one; the effect below lists it. */
  const goTo = (path: string) => {
    if (path === folder) return
    setEntries(null)
    setError(null)
    setChosen(null)
    setDescribed(null)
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
      localStorage.setItem(LAST_KEY, folder)
    } catch {
      // storage unavailable: the browser just starts at Documents next time
    }
    return () => {
      live = false
    }
  }, [folder])

  const shown = useMemo(() => (entries ?? []).filter((e) => e.isFolder || hasExtension(e.name, request.extensions)), [entries, request.extensions])
  const hidden = (entries?.length ?? 0) - shown.length

  const choose = async (entry: FolderEntry) => {
    setChosen(entry)
    setDescribed({ state: 'reading' })
    try {
      const file = { name: entry.name, path: entry.path, bytes: await readFileBytes(entry.path) }
      const text = request.describe ? await request.describe(file) : `${Math.max(1, Math.round(file.bytes.length / 1024)).toLocaleString()} KB`
      setDescribed({ state: 'ok', text, file })
    } catch (err) {
      setDescribed({ state: 'bad', text: err instanceof Error ? err.message : "Inkwell couldn't read that file." })
    }
  }
  const openEntry = (entry: FolderEntry) => {
    if (entry.isFolder) goTo(entry.path)
    else if (described?.state === 'ok' && chosen?.path === entry.path) close(described.file)
    else void choose(entry)
  }
  const confirm = () => {
    if (described?.state === 'ok') close(described.file)
  }
  const up = () => {
    const p = folder && parentOf(folder)
    if (p) goTo(p)
  }
  const systemDialog = async () => {
    const f = await pickFile({ title: request.title, filterName: request.filterName, extensions: [...request.extensions] })
    if (f) close({ ...f, path: '' })
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const next = Math.max(0, Math.min(shown.length - 1, active + (e.key === 'ArrowDown' ? 1 : -1)))
      setActive(next)
      const entry = shown[next]
      if (entry && !entry.isFolder) void choose(entry)
      listRef.current?.children[next]?.scrollIntoView({ block: 'nearest' })
    } else if (e.key === 'Enter' && shown[active]) {
      e.preventDefault()
      openEntry(shown[active])
    } else if (e.key === 'Backspace') {
      e.preventDefault()
      up()
    }
  }

  return (
    <Dialog
      title={request.title}
      width={760}
      onClose={() => close(null)}
      actions={
        <>
          <button className="fb-system" onClick={() => void systemDialog()}>
            Use the system dialog…
          </button>
          <span className="fb-spacer" />
          <button onClick={() => close(null)}>Cancel</button>
          <button className="primary" disabled={described?.state !== 'ok'} onClick={confirm}>
            {request.confirmLabel ?? 'Open'}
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
          </div>
          <ul ref={listRef} className="fb-list" role="listbox" aria-label="Files and folders" tabIndex={0}>
            {error && <li className="fb-note">{error}</li>}
            {!error && entries === null && <li className="fb-note">Looking…</li>}
            {!error && entries !== null && shown.length === 0 && <li className="fb-note">Nothing here to open.</li>}
            {shown.map((e, i) => (
              <li
                key={e.path}
                role="option"
                aria-selected={chosen?.path === e.path}
                className={['fb-entry', e.isFolder && 'fb-entry--folder', chosen?.path === e.path && 'fb-entry--chosen', i === active && 'fb-entry--active'].filter(Boolean).join(' ')}
                onClick={() => {
                  setActive(i)
                  if (e.isFolder) goTo(e.path)
                  else void choose(e)
                }}
                onDoubleClick={() => !e.isFolder && openEntry(e)}
              >
                <Icon name={e.isFolder ? 'folder' : 'file'} size={15} />
                <span className="fb-name">{e.name}</span>
              </li>
            ))}
          </ul>
          <div className="fb-foot">
            {hidden > 0 && (
              <span className="fb-hidden">
                {hidden} other {hidden === 1 ? 'file' : 'files'} here can't be opened ({request.extensions.map((x) => `.${x}`).join(', ')} only)
              </span>
            )}
          </div>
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
        </div>
      </div>
    </Dialog>
  )
}
