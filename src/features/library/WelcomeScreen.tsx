import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import wordmarkUrl from '@/assets/brand/wordmark.png'
import { startImport } from '@/features/import/importStore'
import { useProjectStore } from '@/features/project/projectStore'
import { folderName, type FolderSummary } from '@/features/project/repository'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useActiveCompanion } from '@/features/lunaris/companionStore'
import { liveWanted, useLiveAvatar } from '@/features/lunaris/live/liveAvatar'
import { installUpdate, updateLater, useUpdateStore } from '@/features/updates/updateStore'
import { isTauri } from '@/lib/platform/env'
import { Icon, showMessage, usePrefsStore } from '@/ui'
import { forgetRecent, hideLibrary, inFirstRun, openFromLibrary, refreshLibrary, useLibraryStore } from './libraryStore'
import { openedAgo, type RecentProject } from './recentProjects'
import { FirstRun } from './FirstRun'
import { liveStreak, updateGreeting, welcomeGreeting } from './greeting'
import { WelcomeBubble } from './WelcomeBubble'
import { WelcomeHost } from './WelcomeHost'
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

/** Eyes on what the writer points at (live Lunaris only; her art just smiles). */
const lookAt = (target: Element | null) => useLiveAvatar.getState().element?.lookAt(target)

/** Her resting face between greetings: a light smile (a mood with a strength, as Vis Anima reads it). */
const RESTING = 'happy:0.4'

/**
 * The welcome screen, shown at every launch and from File → Project library…
 * The companion hosts it: Lunaris (live, or in Inkwell's title art) is beside the
 * page and greets the writer in a bubble: where they left off, a streak, or
 * a new version to install. Then the last project to continue, the others,
 * and new, open, import, or the sample story. On the very first run, three
 * setup steps (FirstRun) take the projects' place. A companion without a
 * character gets the same page without her. Encrypted projects show by
 * folder name only.
 */
export function WelcomeScreen() {
  const recents = useLibraryStore((s) => s.recents)
  const missing = useLibraryStore((s) => s.missing)
  const found = useLibraryStore((s) => s.found)
  const projectsFolder = useLibraryStore((s) => s.projectsFolder)
  const loading = useLibraryStore((s) => s.loading)
  const firstRun = useLibraryStore(inFirstRun)
  const current = useProjectStore((s) => (s.project.id === 'sample' ? null : s.project.series?.title ?? s.project.title))
  const companion = useActiveCompanion()
  const update = useUpdateStore((s) => (s.status.kind === 'available' && s.laterFor !== s.status.update.version ? s.status.update : null))
  const [opening, setOpening] = useState<string | null>(null)
  // The first run's looks step gets a wider column.
  const [looks, setLooks] = useState(true)
  const onStep = useCallback((step: string) => setLooks(step === 'look'), [])

  useEffect(() => {
    void refreshLibrary()
  }, [])

  const hosted = companion.look === 'lunaris'
  // Not live: the wide title art, which needs the room (WelcomeHost).
  const live = useLiveAvatar((s) => s.status.kind !== 'failed')
  const painted = !(liveWanted(usePrefsStore((s) => s.liveCompanion), 'lunaris') && live)
  const who = { name: companion.name, persona: companion.look !== 'none' }
  const [now] = useState(() => new Date())
  const [last, ...others] = recents
  const greeting = update ? updateGreeting(who, update.version) : welcomeGreeting({ who, recent: last, gone: !!last && missing.includes(last.location), now })

  // Greet once (a wave, where she can), then rest with a light smile; hovering can change her face for a moment.
  const [mood, setMood] = useState(greeting.mood)
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setSettled(true), 2600)
    return () => clearTimeout(t)
  }, [])
  const [hoverMood, setHoverMood] = useState<string | null>(null)
  const shown = hoverMood ?? (firstRun ? mood : settled ? RESTING : greeting.mood)
  const point = (moodHere?: string) => ({
    onPointerEnter: (e: React.PointerEvent) => {
      lookAt(e.currentTarget)
      if (moodHere) setHoverMood(moodHere)
    },
    onPointerLeave: () => {
      lookAt(null)
      setHoverMood(null)
    },
  })

  const open = async (location: string) => {
    setOpening(location)
    setHoverMood('happy')
    try {
      await openFromLibrary(location)
    } catch (err) {
      setHoverMood('concerned')
      await showMessage({ title: 'Couldn’t open it', message: reason(err) })
    } finally {
      setOpening(null)
      setHoverMood(null)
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
  const opened = (iso: string) => {
    const ago = openedAgo(iso, now)
    return `Opened ${ago === 'Today' || ago === 'Yesterday' ? ago.toLowerCase() : ago}`
  }
  const lastGone = !!last && missing.includes(last.location)
  const foundHere = isTauri && projectsFolder && (found.length > 0 || recents.length === 0)

  return (
    <main className={['welcome', hosted && 'welcome--hosted', hosted && painted && 'welcome--painted', firstRun && looks && 'welcome--looks'].filter(Boolean).join(' ')} aria-label="Welcome">
      {hosted && <WelcomeHost mood={shown} />}
      <div className="welcome-main">
        <h1 className="welcome-wordmark" aria-label="Inkwell" style={{ '--wordmark': `url(${wordmarkUrl})` } as CSSProperties} />

        {firstRun ? (
          <FirstRun name={companion.name} persona={who.persona} onMood={setMood} onStep={onStep} />
        ) : (
          <>
            <WelcomeBubble
              name={companion.name}
              persona={who.persona}
              actions={
                update && (
                  <>
                    <button onClick={() => useUpdateStore.setState({ detailsOpen: true })}>What’s new</button>
                    <button onClick={updateLater}>Later</button>
                    <button className="primary" onClick={() => void installUpdate()}>
                      Install and restart
                    </button>
                  </>
                )
              }
            >
              {greeting.text}
            </WelcomeBubble>

            {last && (
              <div className={lastGone ? 'welcome-continue welcome-continue--gone' : 'welcome-continue'} {...point()}>
                <button className="welcome-continue-open" disabled={lastGone || opening === last.location} onClick={() => void open(last.location)} aria-label={lastGone ? `${last.title ?? folderName(last.location)}: not found` : `Continue ${last.title ?? folderName(last.location)}`}>
                  <span className="welcome-continue-label">{lastGone ? 'Not found' : opening === last.location ? 'Opening…' : 'Continue'}</span>
                  <span className="welcome-continue-title">{last.title ?? folderName(last.location)}</span>
                  <span className="welcome-continue-detail">
                    {lastGone ? 'It was moved or deleted.' : [describe(last), last.chapterTitle && `in “${last.chapterTitle}”`, opened(last.lastOpened)].filter(Boolean).join(' · ')}
                  </span>
                  {!lastGone && liveStreak(last, now) >= 2 && <span className="welcome-streak">{liveStreak(last, now)}-day streak</span>}
                  {isTauri && <span className="welcome-project-path">{last.location}</span>}
                </button>
                <button className="welcome-forget" aria-label={`Remove ${last.title ?? folderName(last.location)} from the list`} data-tip="Remove from the list (the folder stays)" onClick={() => forgetRecent(last.location)}>
                  <Icon name="close" size={14} />
                </button>
              </div>
            )}

            {(others.length > 0 || foundHere) && (
              <section className="welcome-list" aria-label="Your projects">
                {others.length > 0 && (
                  <>
                    <h2 className="welcome-heading">Recent</h2>
                    <ul className="welcome-projects">
                      {others.map((r) => (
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
                          point={point()}
                        />
                      ))}
                    </ul>
                  </>
                )}
                {foundHere && (
                  <>
                    <h2 className="welcome-heading">In {folderName(projectsFolder)}</h2>
                    {found.length === 0 ? (
                      <p className="muted welcome-empty">{loading ? 'Looking…' : `New projects go in ${projectsFolder}.`}</p>
                    ) : (
                      <ul className="welcome-projects">
                        {found.map((f: FolderSummary) => (
                          <ProjectRow key={f.location} name={f.title ?? folderName(f.location)} detail={describe(f)} location={f.location} busy={opening === f.location} onOpen={() => void open(f.location)} point={point()} />
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </section>
            )}

            <nav className="welcome-actions" aria-label="Start">
              <button className={last ? undefined : 'primary'} onClick={() => useWorkspaceStore.getState().setNewProjectOpen(true)} {...point('happy:0.6')}>
                <Icon name="plus" size={16} /> New project…
              </button>
              <button onClick={() => void openAnother()} {...point()}>
                <Icon name="folder" size={16} /> Open a folder…
              </button>
              <button onClick={() => void startImport()} {...point('curious')}>
                <Icon name="file" size={16} /> Import a manuscript…
              </button>
              <button onClick={hideLibrary} {...point()}>
                <Icon name="read" size={16} /> {current ? `Back to “${current}”` : 'Explore the sample story'}
              </button>
            </nav>
          </>
        )}
      </div>
    </main>
  )
}

function ProjectRow(props: {
  name: string
  detail: string
  when?: string
  location: string
  gone?: boolean
  busy: boolean
  onOpen: () => void
  onForget?: () => void
  point: { onPointerEnter: (e: React.PointerEvent) => void; onPointerLeave: () => void }
}) {
  const { name, detail, when, location, gone, busy, onOpen, onForget, point } = props
  return (
    <li className={gone ? 'welcome-project welcome-project--gone' : 'welcome-project'} {...point}>
      <button className="welcome-project-open" disabled={gone || busy} onClick={onOpen} aria-label={gone ? `${name}: not found` : `Open ${name}`}>
        <span className="welcome-project-name">{name}</span>
        <span className="welcome-project-detail">
          {gone ? 'Not found: it was moved or deleted.' : busy ? 'Opening…' : [detail, when].filter(Boolean).join(' · ')}
        </span>
        {isTauri && <span className="welcome-project-path">{location}</span>}
        {!gone && (
          <span className="welcome-project-go">
            <Icon name="chevronRight" size={16} />
          </span>
        )}
      </button>
      {onForget && (
        <button className="welcome-forget" aria-label={`Remove ${name} from the list`} data-tip="Remove from the list (the folder stays)" onClick={onForget}>
          <Icon name="close" size={14} />
        </button>
      )}
    </li>
  )
}
