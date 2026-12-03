// @vitest-environment happy-dom
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { encryptProject } from '@/features/encryption/encryptionStore'
import { clearKeyring } from '@/features/encryption/keyring'
import { useProjectStore } from '@/features/project/projectStore'
import { describeFolderWith } from '@/features/project/repository'
import { createProjectFromTemplate } from '@/features/project/templates'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import type { FsEntry, ProjectFs } from '@/features/project/projectFiles'
import { newRecoveryKey } from '@/lib/crypto/sealing'
import { forgetRecent, hideLibrary, openFromLibrary, refreshLibrary, showLibrary, startRecentTracking, useLibraryStore } from './libraryStore'
import { forgetProject, openedAgo, readRecents, rememberProject, sameFolder, updateRecent, type RecentProject } from './recentProjects'

const at = '2026-12-03T10:00:00.000Z'

describe('the recent list', () => {
  it('puts the latest on top, keeps what an update leaves out, and never keeps an encrypted project’s title', () => {
    let list = rememberProject([], { location: 'C:/Books/Ember', title: 'The Ember Lantern', words: 12, chapters: 3, lastOpened: at })
    list = rememberProject(list, { location: 'C:/Books/Glass', title: 'Glass Marsh', lastOpened: at })
    list = rememberProject(list, { location: 'c:\\books\\ember\\', lastOpened: '2026-12-04T10:00:00.000Z', view: 'write', chapterId: 'ch_1' })
    expect(list.map((r) => r.title)).toEqual(['The Ember Lantern', 'Glass Marsh'])
    expect(list[0]).toMatchObject({ words: 12, chapters: 3, view: 'write', chapterId: 'ch_1', lastOpened: '2026-12-04T10:00:00.000Z' })
    list = updateRecent(list, 'C:/Books/Glass', { encrypted: true, title: 'Glass Marsh', words: 900 })
    expect(list[1]).toMatchObject({ encrypted: true, title: null, words: null, chapters: null })
    expect(forgetProject(list, 'C:/Books/Ember/').map((r) => r.location)).toEqual(['C:/Books/Glass'])
    for (let i = 0; i < 20; i++) list = rememberProject(list, { location: `C:/Books/${i}`, lastOpened: at })
    expect(list).toHaveLength(12)
  })

  it('compares folders as the system does', () => {
    expect(sameFolder('C:\\Books\\Ember', 'c:/books/ember/')).toBe(true)
    expect(sameFolder('/home/ana/Ember', '/home/ana/ember')).toBe(false)
  })

  it('reads the saved list, dropping what’s malformed or sealed', () => {
    const read = readRecents([
      { location: 'C:/A', lastOpened: at, title: 'A', words: 5, chapters: 1, view: 'write', chapterId: 'ch' },
      { location: 'C:/B', lastOpened: at, encrypted: true, title: 'leaked', words: 7 },
      { location: 'c:/a', lastOpened: at },
      { location: '', lastOpened: at },
      { location: 'C:/C', lastOpened: at, view: 'nowhere', words: -1 },
      'nope',
    ])
    expect(read).toEqual<RecentProject[]>([
      { location: 'C:/A', kind: 'project', encrypted: false, title: 'A', words: 5, chapters: 1, lastOpened: at, view: 'write', chapterId: 'ch' },
      { location: 'C:/B', kind: 'project', encrypted: true, title: null, words: null, chapters: null, lastOpened: at },
      { location: 'C:/C', kind: 'project', encrypted: false, title: null, words: null, chapters: null, lastOpened: at },
    ])
  })

  it('says when, in words', () => {
    const now = new Date(2026, 11, 3, 18)
    expect(openedAgo(new Date(2026, 11, 3, 8).toISOString(), now)).toBe('Today')
    expect(openedAgo(new Date(2026, 11, 2, 23).toISOString(), now)).toBe('Yesterday')
    expect(openedAgo(new Date(2026, 10, 30).toISOString(), now)).toBe('3 days ago')
    expect(openedAgo(new Date(2026, 9, 1).toISOString(), now)).toMatch(/Oct/)
    expect(openedAgo('not a date', now)).toBe('')
  })
})

/** A file system in memory. */
function memoryFs(files: Record<string, string>): ProjectFs {
  const bytes = new Map<string, Uint8Array>(Object.entries(files).map(([p, t]) => [p, new TextEncoder().encode(t)]))
  const fs: ProjectFs = {
    exists: async (p) => bytes.has(p) || [...bytes.keys()].some((k) => k.startsWith(`${p}/`)),
    mkdir: async () => {},
    readDir: async (dir): Promise<FsEntry[]> => {
      const names = new Map<string, boolean>()
      for (const k of bytes.keys()) if (k.startsWith(`${dir}/`)) names.set(k.slice(dir.length + 1).split('/')[0], !k.slice(dir.length + 1).includes('/'))
      return [...names].map(([name, isFile]) => ({ name, isFile, isDirectory: !isFile }))
    },
    remove: async (p) => void bytes.delete(p),
    readFile: async (p) => bytes.get(p) ?? Promise.reject(new Error(`no ${p}`)),
    writeFile: async (p, d) => void bytes.set(p, d),
    readTextFile: async (p) => new TextDecoder().decode(await fs.readFile(p)),
    writeTextFile: async (p, t) => fs.writeFile(p, new TextEncoder().encode(t)),
  }
  return fs
}

const book = (title: string, words: number[], inSeries = false) =>
  JSON.stringify({ title, inSeries: inSeries || undefined, chapterOrder: words.map((_, i) => `c${i}`), chapterMeta: Object.fromEntries(words.map((w, i) => [`c${i}`, { wordCount: w }])) })

describe('reading a folder without opening it', () => {
  const fs = memoryFs({
    'Inkwell/Ember/project.json': book('The Ember Lantern', [100, 250]),
    'Inkwell/Saga/series.json': JSON.stringify({ info: { id: 's', title: 'The Ash Saga', books: [{ id: 'b1' }, { id: 'b2' }] } }),
    'Inkwell/Saga/books/b1/project.json': book('Book One', [10, 20], true),
    'Inkwell/Saga/books/b2/project.json': book('Book Two', [5], true),
    'Inkwell/Locked/project.json': 'INKWELL sealed bytes',
    'Inkwell/Locked/encryption.json': '{}',
    'Inkwell/Notes/todo.txt': 'mine',
  })

  it('tells projects, series and encrypted ones apart', async () => {
    expect(await describeFolderWith(fs, 'Inkwell/Ember')).toEqual({ location: 'Inkwell/Ember', kind: 'project', encrypted: false, title: 'The Ember Lantern', words: 350, chapters: 2 })
    expect(await describeFolderWith(fs, 'Inkwell/Saga')).toEqual({ location: 'Inkwell/Saga', kind: 'series', encrypted: false, title: 'The Ash Saga', words: 35, chapters: 3, books: 2 })
    expect(await describeFolderWith(fs, 'Inkwell/Locked')).toEqual({ location: 'Inkwell/Locked', kind: 'project', encrypted: true, title: null, words: null, chapters: null })
    expect(await describeFolderWith(fs, 'Inkwell/Notes')).toBeNull()
    // A book of a series opens from its series.
    expect(await describeFolderWith(fs, 'Inkwell/Saga/books/b1')).toBeNull()
  })
})

describe('the welcome screen (browser storage)', () => {
  const stop = startRecentTracking()
  afterAll(stop)
  const state = () => useLibraryStore.getState()

  beforeEach(async () => {
    localStorage.clear()
    clearKeyring()
    useLibraryStore.setState({ showing: true, recents: [], missing: [], found: [] })
  })

  it('steps aside for a new project and remembers it, with where the writer left off', async () => {
    expect(state().showing).toBe(true)
    const project = createProjectFromTemplate('blank', 'The Ember Lantern', '')
    await useProjectStore.getState().createProject(project, 'localStorage')
    expect(state().showing).toBe(false)
    expect(state().recents).toMatchObject([{ location: 'localStorage', kind: 'project', title: 'The Ember Lantern', encrypted: false }])

    const chapterId = project.chapterOrder[0]
    useWorkspaceStore.getState().openChapter(chapterId)
    expect(state().recents[0]).toMatchObject({ view: 'write', chapterId })
    expect(JSON.parse(localStorage.getItem('inkwell:recent')!)[0]).toMatchObject({ view: 'write', chapterId })

    // As after a restart: the list says "writing, that chapter"; the workspace is elsewhere.
    const saved = state().recents
    useWorkspaceStore.setState({ view: 'outline', activeChapterId: null })
    expect(state().recents[0]).toMatchObject({ view: 'outline', chapterId: undefined })
    useLibraryStore.setState({ recents: saved })
    await showLibrary()
    expect(state().showing).toBe(true)
    expect(await openFromLibrary('localStorage')).toBe(true)
    expect(state().showing).toBe(false)
    expect(useWorkspaceStore.getState()).toMatchObject({ view: 'write', activeChapterId: chapterId })

    // A chapter that's gone since: the canvas instead of an empty page.
    useLibraryStore.setState({ recents: [{ ...saved[0], chapterId: 'ch_deleted' }] })
    expect(await openFromLibrary('localStorage')).toBe(true)
    expect(useWorkspaceStore.getState()).toMatchObject({ view: 'canvas', activeChapterId: null })
  })

  it('reads counts again and lists the projects folder; a gone project is marked and can be removed', async () => {
    const project = createProjectFromTemplate('blank', 'Glass Marsh', '')
    await useProjectStore.getState().createProject(project, 'localStorage')
    useLibraryStore.setState({ recents: [...state().recents, { location: 'C:/Gone', kind: 'project', encrypted: false, title: 'Gone', words: 1, chapters: 1, lastOpened: at }] })
    await refreshLibrary()
    expect(state().missing).toEqual(['C:/Gone'])
    expect(state().recents[0]).toMatchObject({ title: 'Glass Marsh', words: 0, chapters: project.chapterOrder.length })
    // In the browser the projects folder is its storage, whose one project is already listed.
    expect(state().found).toEqual([])
    forgetRecent('C:/Gone')
    expect(state().recents.map((r) => r.location)).toEqual(['localStorage'])
    hideLibrary()
  })

  it('keeps only the folder of an encrypted project', async () => {
    await useProjectStore.getState().createProject(createProjectFromTemplate('blank', 'The Sealed Book', ''), 'localStorage')
    expect(state().recents[0].title).toBe('The Sealed Book')
    await encryptProject('lantern road test', newRecoveryKey())
    useProjectStore.getState().change((p) => ({ ...p, title: 'The Sealed Book, revised' }), { label: 'rename' })
    await useProjectStore.getState().saveNow()
    expect(state().recents[0]).toMatchObject({ encrypted: true, title: null, words: null })
    expect(localStorage.getItem('inkwell:recent')).not.toContain('Sealed')
    await refreshLibrary()
    expect(state().recents[0]).toMatchObject({ encrypted: true, title: null })
  })

  it('saves the open project before opening another', async () => {
    await useProjectStore.getState().createProject(createProjectFromTemplate('blank', 'First', ''), 'localStorage')
    useProjectStore.getState().change((p) => ({ ...p, title: 'First, edited' }), { label: 'rename' })
    expect(useProjectStore.getState().saveState).toBe('dirty')
    await useProjectStore.getState().openFolder('localStorage')
    expect(useProjectStore.getState().project.title).toBe('First, edited')
  })
})
