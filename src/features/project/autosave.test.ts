import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { projectRepository } from './repository'
import { AUTOSAVE_MAX_MS, AUTOSAVE_MS, useProjectStore } from './projectStore'
import { atomicWrites, type RenamingFs } from './projectFiles'

describe('autosave', () => {
  let save: ReturnType<typeof vi.spyOn>
  beforeEach(() => {
    vi.useFakeTimers()
    save = vi.spyOn(projectRepository, 'save').mockResolvedValue()
    vi.spyOn(projectRepository, 'writeBackup').mockResolvedValue()
    useProjectStore.setState({ location: 'C:/books/Lantern', saveState: 'saved' })
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })
  const type = () => useProjectStore.getState().setGoals({ ...useProjectStore.getState().project.goals, daily: Math.random() } as never)

  it('saves shortly after you stop', async () => {
    type()
    await vi.advanceTimersByTimeAsync(AUTOSAVE_MS - 100)
    expect(save).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(200)
    expect(save).toHaveBeenCalledTimes(1)
    expect(useProjectStore.getState().saveState).toBe('saved')
  })

  it('saves at least every ten seconds while you type without stopping', async () => {
    for (let t = 0; t < AUTOSAVE_MAX_MS + 1000; t += 1000) {
      type()
      await vi.advanceTimersByTimeAsync(1000)
    }
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('stays unsaved when a change lands while saving, so closing still saves it', async () => {
    let finish!: () => void
    save.mockImplementationOnce(() => new Promise<void>((r) => (finish = r)))
    type()
    await vi.advanceTimersByTimeAsync(AUTOSAVE_MS)
    type() // while the first save is writing
    finish()
    await vi.advanceTimersByTimeAsync(0)
    expect(useProjectStore.getState().saveState).toBe('dirty')
    await useProjectStore.getState().saveIfDirty()
    expect(save).toHaveBeenCalledTimes(2)
    expect(useProjectStore.getState().saveState).toBe('saved')
  })
})

describe('all-or-nothing writes', () => {
  function disk(renameFails = false) {
    const files = new Map<string, string>()
    const fs = {
      exists: async (p: string) => files.has(p),
      writeFile: async (p: string, d: Uint8Array) => void files.set(p, new TextDecoder().decode(d)),
      rename: async (from: string, to: string) => {
        if (renameFails) throw new Error('in use')
        files.set(to, files.get(from)!)
        files.delete(from)
      },
      remove: async (p: string) => void files.delete(p),
    } as unknown as RenamingFs
    return { files, fs: atomicWrites(fs) }
  }

  it('writes beside the file, then renames it over the old one', async () => {
    const { files, fs } = disk()
    files.set('ch.json', 'old')
    await fs.writeTextFile('ch.json', 'new')
    expect([...files]).toEqual([['ch.json', 'new']])
  })

  it('writes in place when the rename can’t happen, leaving no stray file', async () => {
    const { files, fs } = disk(true)
    files.set('ch.json', 'old')
    await fs.writeTextFile('ch.json', 'new')
    expect([...files]).toEqual([['ch.json', 'new']])
  })
})
