import { describe, expect, it } from 'vitest'
import { createEncryption, isSealed, newRecoveryKey, type ProjectKey } from '@/lib/crypto/sealing'
import { readImages, saveImages } from './repository'
import { LockedError, projectFilesIn, rewriteProjectFiles, sealedFs, type FsEntry, type ProjectFs } from './projectFiles'

/** A file system in memory: paths with forward slashes. */
function memoryFs(files: Record<string, string>): ProjectFs & { bytes: Map<string, Uint8Array> } {
  const bytes = new Map<string, Uint8Array>(Object.entries(files).map(([p, t]) => [p, new TextEncoder().encode(t)]))
  const fs = {
    bytes,
    exists: async (p: string) => bytes.has(p) || [...bytes.keys()].some((k) => k.startsWith(`${p}/`)),
    mkdir: async () => {},
    readDir: async (dir: string): Promise<FsEntry[]> => {
      const names = new Map<string, boolean>()
      for (const k of bytes.keys()) if (k.startsWith(`${dir}/`)) {
        const rest = k.slice(dir.length + 1)
        names.set(rest.split('/')[0], !rest.includes('/'))
      }
      return [...names].map(([name, isFile]) => ({ name, isFile, isDirectory: !isFile }))
    },
    remove: async (p: string) => void bytes.delete(p),
    readFile: async (p: string) => {
      const b = bytes.get(p)
      if (!b) throw new Error(`no ${p}`)
      return b
    },
    writeFile: async (p: string, data: Uint8Array) => void bytes.set(p, data),
    readTextFile: async (p: string) => new TextDecoder().decode(await fs.readFile(p)),
    writeTextFile: async (p: string, t: string) => fs.writeFile(p, new TextEncoder().encode(t)),
  }
  return fs
}

const book = {
  'Book/project.json': '{"title":"The Ember Lantern"}',
  'Book/codex.json': '{}',
  'Book/chapters/ch1.json': '{"type":"doc"}',
  'Book/snapshots/ch1.json': '[]',
  'Book/chapters/ch1.json.saving': 'half a fi',
  'Book/images/img_ab.webp': 'pixels',
  'Book/notes to self.txt': 'mine',
  'Book/encryption.json': '{}',
}

describe('project files', () => {
  it('are the book’s own files only, in books of a series too', async () => {
    const fs = memoryFs({ ...book, 'Series/series.json': '{}', 'Series/codex.json': '{}', 'Series/books/b1/project.json': '{}', 'Series/books/b1/chapters/c.json': '{}', 'Series/cover.psd': 'x' })
    expect((await projectFilesIn(fs, 'Book')).sort()).toEqual(['Book/chapters/ch1.json', 'Book/codex.json', 'Book/images/img_ab.webp', 'Book/project.json', 'Book/snapshots/ch1.json'])
    expect((await projectFilesIn(fs, 'Series')).sort()).toEqual(['Series/books/b1/chapters/c.json', 'Series/books/b1/project.json', 'Series/codex.json', 'Series/series.json'])
  })

  it('keep pictures: cards’ own go when unused, those in the text stay', async () => {
    const fs = memoryFs({})
    const images = { img_ab: 'data:image/webp;base64,AAEC', pic_cd: 'data:image/jpeg;base64,AwQF', pic_ef: 'data:image/png;base64,BgcI' }
    await saveImages(fs, 'Book', images)
    expect([...fs.bytes.keys()].sort()).toEqual(['Book/images/img_ab.webp', 'Book/images/pic_cd.jpg', 'Book/images/pic_ef.png'])
    expect(await readImages(fs, 'Book')).toEqual(images)
    await saveImages(fs, 'Book', { pic_cd: images.pic_cd })
    expect([...fs.bytes.keys()].sort()).toEqual(['Book/images/pic_cd.jpg', 'Book/images/pic_ef.png'])
  })

  it('are sealed as they’re written once unlocked, and refuse to be read when locked', async () => {
    const raw = memoryFs(book)
    const key: ProjectKey = await createEncryption('password a', newRecoveryKey())
    let unlocked: ProjectKey | null = key
    const fs = sealedFs(raw, (p) => (p.startsWith('Book/') ? unlocked : null))
    await fs.writeTextFile('Book/chapters/ch2.json', '{"secret":true}')
    expect(isSealed(raw.bytes.get('Book/chapters/ch2.json')!)).toBe(true)
    expect(await fs.readTextFile('Book/chapters/ch2.json')).toBe('{"secret":true}')
    // Plain files (written before encryption) still read.
    expect(await fs.readTextFile('Book/project.json')).toBe('{"title":"The Ember Lantern"}')
    unlocked = null
    await expect(fs.readTextFile('Book/chapters/ch2.json')).rejects.toBeInstanceOf(LockedError)
  })

  it('are all written again sealed, then plain again', async () => {
    const raw = memoryFs(book)
    const { key } = await createEncryption('password a', newRecoveryKey())
    await rewriteProjectFiles(raw, 'Book', key, key)
    const own = await projectFilesIn(raw, 'Book')
    expect(own.every((p) => isSealed(raw.bytes.get(p)!))).toBe(true)
    expect(new TextDecoder().decode(raw.bytes.get('Book/notes to self.txt'))).toBe('mine')
    await expect(rewriteProjectFiles(raw, 'Book', null, null)).rejects.toBeInstanceOf(LockedError)
    await rewriteProjectFiles(raw, 'Book', key, null)
    expect(Object.fromEntries(own.map((p) => [p, new TextDecoder().decode(raw.bytes.get(p))]))).toEqual(Object.fromEntries(own.map((p) => [p, book[p as keyof typeof book]])))
  })
})
