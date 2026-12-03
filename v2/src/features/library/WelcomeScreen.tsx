import { useEffect, useState } from 'react'
import { startImport } from '@/features/import/importStore'
import { useProjectStore } from '@/features/project/projectStore'
import { folderName, type FolderSummary } from '@/features/project/repository'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { isTauri } from '@/lib/platform/env'
import { Icon, showMessage } from '@/ui'
import { forgetRecent, hideLibrary, openFromLibrary, refreshLibrary, useLibraryStore } from './libraryStore'
import { openedAgo, type RecentProject } from './recentProjects'
import './library.css'

const reason = (err: unknown) => (err instanceof Error ? err.message : String(err))
const count = (n: number, one: string, many: string) => `${n.toLocaleString()} ${n === 1 ? one : many}`

/** "84,210 words · 32 chapters", "Series · 3 books · 120,400 words", or "Encrypted". */
function describe(p: Pick<RecentProject, 'kind' | 'encrypted' | 'words' | 'chapters' | 'books'>): string {
  const parts: string[] = []
  if (p.kind === 'series') parts.push(p.books !== undefined ? `Series · ${count(p.books, 'book', 'books')}` : 'Series')
  if (p.encrypted) parts.push('Encrypted')
  else {
    if (p.words !== null) parts.push(count(p.words, 'word', 'words'))
    if (p.chapters !== null && p.kind === 'project') parts.push(count(p.chapters, 'chapter', 'chapters'))
  }
  return parts.join(' · ')
}

/**
 * The welcome screen, shown at every launch and from File → Project library…:
 * the projects opened lately and those in Documents/Inkwell, each with its
 * size, to open where you left off; and new, open, import, or the sample
 * story. Encrypted projects show by folder name only.
 */
export function WelcomeScreen() {
  const recents = useLibraryStore((s) => s.recents)
  const missing = useLibraryStore((s) => s.missing)
  const found = useLibraryStore((s) => s.found)
  const projectsFolder = useLibraryStore((s) => s.projectsFolder)
  const loading = useLibraryStore((s) => s.loading)
  const current = useProjectStore((s) => (s.project.id === 'sample' ? null : s.project.series?.title ?? s.project.title))
  const [opening, setOpening] = useState<string | null>(null)

  useEffect(() => {
    void refreshLibrary()
  }, [])

  const open = async (location: string) => {
    setOpening(location)
    try {
      await openFromLibrary(location)
    } catch (err) {
      await showMessage({ title: 'Couldn’t open it', message: reason(err) })
    } finally {
      setOpening(null)
    }
  }
  const openAnother = async () => {
    try {
      await useProjectStore.getState().openProject()
    } catch (err) {
      await showMessage({ title: 'Couldn’t open it', message: reason(err) })
    }
  }
  // "Today", "Yesterday": counted from when the screen opened.
  const [now] = useState(() => new Date())
  const opened = (iso: string) => {
    const ago = openedAgo(iso, now)
    return `Opened ${ago === 'Today' || ago === 'Yesterday' ? ago.toLowerCase() : ago}`
  }

  return (
    <main className="welcome" aria-label="Welcome">
      <div className="welcome-inner">
        <header className="welcome-head">
          <h1 className="welcome-title">Inkwell</h1>
          <p className="muted welcome-lede">{recents.length ? 'Welcome back. Pick up where you left off.' : 'A writing studio with a story canvas, and a companion who reads along.'}</p>
        </header>
        <div className="welcome-cols">
          <nav className="welcome-actions" aria-label="Start">
            <button className="primary" onClick={() => useWorkspaceStore.getState().setNewProjectOpen(true)}>
              <Icon name="plus" size={16} /> New project…
            </button>
            <button onClick={() => void openAnother()}>
              <Icon name="folder" size={16} /> Open a folder…
            </button>
            <button onClick={() => void startImport()}>
              <Icon name="file" size={16} /> Import a manuscript…
            </button>
            <button onClick={hideLibrary}>
              <Icon name="read" size={16} /> {current ? `Back to “${current}”` : 'Explore the sample story'}
            </button>
          </nav>
          <section className="welcome-list" aria-label="Your projects">
            <h2 className="welcome-heading">Recent</h2>
            {recents.length === 0 ? (
              <p className="muted welcome-empty">Projects you open or start show here, with where you left off.</p>
            ) : (
              <ul className="welcome-projects">
                {recents.map((r) => (
                  <ProjectRow
                    key={r.location}
                    name={r.title ?? folderName(r.location)}
                    detail={describe(r)}
                    when={opened(r.lastOpened)}
                    location={r.location}
                    gone={missing.includes(r.location)}
                    busy={opening === r.location}
                    onOpen={() => void open(r.location)}
                    onForget={() => forgetRecent(r.location)}
                  />
                ))}
              </ul>
            )}
            {isTauri && projectsFolder && (found.length > 0 || recents.length === 0) && (
              <>
                <h2 className="welcome-heading">In {folderName(projectsFolder)}</h2>
                {found.length === 0 ? (
                  <p className="muted welcome-empty">{loading ? 'Looking…' : `New projects go in ${projectsFolder}.`}</p>
                ) : (
                  <ul className="welcome-projects">
                    {found.map((f: FolderSummary) => (
                      <ProjectRow
                        key={f.location}
                        name={f.title ?? folderName(f.location)}
                        detail={describe(f)}
                        location={f.location}
                        busy={opening === f.location}
                        onOpen={() => void open(f.location)}
                      />
                    ))}
                  </ul>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  )
}

function ProjectRow(props: { name: string; detail: string; when?: string; location: string; gone?: boolean; busy: boolean; onOpen: () => void; onForget?: () => void }) {
  const { name, detail, when, location, gone, busy, onOpen, onForget } = props
  return (
    <li className={gone ? 'welcome-project welcome-project--gone' : 'welcome-project'}>
      <button className="welcome-project-open" disabled={gone || busy} onClick={onOpen} aria-label={gone ? `${name}: not found` : `Open ${name}`}>
        <span className="welcome-project-name">{name}</span>
        <span className="welcome-project-detail">
          {gone ? 'Not found: it was moved or deleted.' : busy ? 'Opening…' : [detail, when].filter(Boolean).join(' · ')}
        </span>
        {isTauri && <span className="welcome-project-path">{location}</span>}
      </button>
      {onForget && (
        <button className="welcome-forget" aria-label={`Remove ${name} from the list`} data-tip="Remove from the list (the folder stays)" onClick={onForget}>
          <Icon name="close" size={14} />
        </button>
      )}
    </li>
  )
}
