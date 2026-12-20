// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FolderEntry } from '@/lib/platform/fileSystem'
import { FileBrowser } from './FileBrowser'
import { browseForFolder, browseForSave, useFileBrowserStore } from './fileBrowserStore'

const disk = vi.hoisted(() => ({ folders: {} as Record<string, FolderEntry[]> }))
const allowPath = vi.hoisted(() => vi.fn(async (_path: string, _kind: 'folder' | 'file') => {}))
const makeFolder = vi.hoisted(() => vi.fn(async (path: string) => {
  const i = path.lastIndexOf('\\')
  const dir = path.slice(0, i)
  disk.folders[dir] = [...(disk.folders[dir] ?? []), { name: path.slice(i + 1), path, isFolder: true }]
  disk.folders[path] = []
}))
vi.mock('@/lib/platform/fileSystem', async (original) => ({
  ...(await original<typeof import('@/lib/platform/fileSystem')>()),
  canBrowse: true,
  usualPlaces: async () => [{ label: 'Documents', path: 'C:\\Users\\me\\Documents' }],
  listDrives: async () => [{ label: 'C:', path: 'C:\\' }, { label: 'D:', path: 'D:\\' }],
  listFolder: async (path: string) => {
    const found = disk.folders[path]
    if (!found) throw new Error('gone')
    return [...found]
  },
  allowPath,
  makeFolder,
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const DOCS = 'C:\\Users\\me\\Documents'
const at = (name: string, isFolder = true): FolderEntry => ({ name, path: `${DOCS}\\${name}`, isFolder })
const settle = () => act(async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 0)) })
const button = (label: string) => [...document.querySelectorAll('button')].find((b) => b.textContent === label)!
const row = (name: string) => [...document.querySelectorAll('.fb-entry')].find((r) => r.querySelector('.fb-name')?.textContent === name)!
const type = (input: HTMLInputElement, value: string) => {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
  set.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

describe('the file browser', () => {
  let host: HTMLDivElement
  let root: Root
  beforeEach(() => {
    localStorage.clear()
    allowPath.mockClear()
    makeFolder.mockClear()
    disk.folders = {
      [DOCS]: [at('Notes'), at('The Ember Lantern'), at('old draft.docx', false), at('cover.png', false)],
      [`${DOCS}\\Notes`]: [],
      [`${DOCS}\\The Ember Lantern`]: [],
    }
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    act(() => root.render(<FileBrowser />))
  })
  afterEach(() => {
    act(() => useFileBrowserStore.getState().close(null))
    act(() => root.unmount())
    host.remove()
  })

  it('marks project folders, chooses one with a double-click, and allows Inkwell into it', async () => {
    let chosen: string | null | undefined
    void browseForFolder({
      title: 'Open a project',
      chooseMarked: true,
      describeFolder: async (p) => (p.endsWith('Lantern') ? { text: 'The Ember Lantern · 3 chapters' } : null),
      check: (_p, note) => (note ? null : 'Not an Inkwell project.'),
    }).then((p) => (chosen = p))
    await settle()
    // Every drive, under the usual places.
    expect([...document.querySelectorAll('.fb-places button')].map((b) => b.textContent)).toEqual(['Documents', 'C:', 'D:'])
    // Folders only, the project marked.
    expect([...document.querySelectorAll('.fb-name')].map((n) => n.textContent)).toEqual(['Notes', 'The Ember Lantern'])
    expect(row('The Ember Lantern').querySelector('.fb-mark')?.textContent).toBe('The Ember Lantern · 3 chapters')
    // The open folder isn't a project: Choose stays off and says why.
    expect(document.querySelector('.fb-preview')?.textContent).toContain('Not an Inkwell project.')
    expect(button('Choose').disabled).toBe(true)

    act(() => row('The Ember Lantern').dispatchEvent(new MouseEvent('dblclick', { bubbles: true })))
    await settle()
    expect(allowPath).toHaveBeenCalledWith(`${DOCS}\\The Ember Lantern`, 'folder')
    expect(chosen).toBe(`${DOCS}\\The Ember Lantern`)
  })

  it('goes into a plain folder on double-click, and chooses the open folder when nothing is picked', async () => {
    let chosen: string | null | undefined
    void browseForFolder({ title: 'Where should the project folder go?' }).then((p) => (chosen = p))
    await settle()
    act(() => row('Notes').dispatchEvent(new MouseEvent('dblclick', { bubbles: true })))
    await settle()
    expect(document.querySelector('.fb-path')?.textContent).toContain('Notes')
    act(() => button('Choose').click())
    await settle()
    expect(chosen).toBe(`${DOCS}\\Notes`)
  })

  it('makes a new folder in place, refusing names Windows won’t take', async () => {
    void browseForFolder({ title: 'Choose' })
    await settle()
    act(() => (document.querySelector('[aria-label="New folder"]') as HTMLButtonElement).click())
    const input = document.querySelector('.fb-new input') as HTMLInputElement
    act(() => type(input, 'Book: Two'))
    act(() => input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })))
    await settle()
    expect(document.querySelector('.fb-new-error')?.textContent).toContain('can’t have')
    expect(makeFolder).not.toHaveBeenCalled()
    act(() => type(input, 'Book Two'))
    act(() => input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })))
    await settle()
    expect(makeFolder).toHaveBeenCalledWith(`${DOCS}\\Book Two`)
    expect(row('Book Two').getAttribute('aria-selected')).toBe('true')
  })

  it('saves with the extension added, and asks before replacing a file', async () => {
    let saved: string | null | undefined
    void browseForSave({ title: 'Save Word document', fileName: 'old draft', extension: 'docx', filterName: 'Word document' }).then((p) => (saved = p))
    await settle()
    // Only files of its type, beside the folders.
    expect([...document.querySelectorAll('.fb-name')].map((n) => n.textContent)).toEqual(['Notes', 'The Ember Lantern', 'old draft.docx'])
    act(() => button('Save').click())
    await settle()
    expect(document.querySelector('.fb-save-note')?.textContent).toBe('“old draft.docx” is already here. Replace it?')
    expect(saved).toBeUndefined()
    act(() => button('Replace').click())
    await settle()
    expect(allowPath).toHaveBeenCalledWith(`${DOCS}\\old draft.docx`, 'file')
    expect(saved).toBe(`${DOCS}\\old draft.docx`)
  })

  it('saves a new name straight away, and cancelling answers null', async () => {
    let saved: string | null | undefined
    void browseForSave({ title: 'Save', fileName: 'Lantern', extension: 'docx', filterName: 'Word document' }).then((p) => (saved = p))
    await settle()
    act(() => button('Save').click())
    await settle()
    expect(saved).toBe(`${DOCS}\\Lantern.docx`)

    let again: string | null | undefined = 'x'
    void browseForSave({ title: 'Save', fileName: 'Lantern', extension: 'docx', filterName: 'Word document' }).then((p) => (again = p))
    await settle()
    act(() => button('Cancel').click())
    await settle()
    expect(again).toBeNull()
  })

  it('shows why when Inkwell may not use the chosen place', async () => {
    allowPath.mockRejectedValueOnce('Inkwell’s browser only reaches inside your home folder.')
    void browseForSave({ title: 'Save', fileName: 'Lantern', extension: 'docx', filterName: 'Word document' })
    await settle()
    act(() => button('Save').click())
    await settle()
    expect(document.querySelector('.fb-save-note')?.textContent).toContain('only reaches inside your home folder')
    expect(useFileBrowserStore.getState().request).not.toBeNull()
  })
})
