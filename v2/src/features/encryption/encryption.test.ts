// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import type { Chapter } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { projectRepository } from '@/features/project/repository'
import { createProjectFromTemplate } from '@/features/project/templates'
import { createEncryption, newRecoveryKey } from '@/lib/crypto/sealing'
import { changeProjectPassword, decryptProject, encryptProject, refreshEncryption, setRemembered, tryUnlock, useEncryptionStore } from './encryptionStore'
import { carriedKey, clearKeyring, keyForPath, setActiveEncryption, setRootKey, trackWrite, writesSettled } from './keyring'

const state = () => useProjectStore.getState()
const chapter = (id: string, text: string): Chapter => ({
  id,
  title: 'Hollowmere',
  synopsis: '',
  status: 'draft',
  content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] },
  wordCount: 2,
})
/** Everything the browser preview stored for the project, as one text. */
const stored = () =>
  Object.keys(localStorage)
    .filter((k) => k.startsWith('inkwell:dev-') && k !== 'inkwell:dev-encryption')
    .map((k) => localStorage.getItem(k))
    .join('\n')

/** Answer the Unlock dialog when it asks, as the writer would. */
function answerUnlock(secret: string | null, recovery = false, remember = false) {
  const stop = useEncryptionStore.subscribe((s) => {
    const req = s.unlock
    if (!req) return
    stop()
    useEncryptionStore.setState({ unlock: null })
    if (secret === null) return req.resolve(null)
    void tryUnlock(req.header, secret, recovery, remember).then(req.resolve)
  })
}

/** Forget everything unlocked this session, as after a restart. */
const restart = () => clearKeyring()

describe('project encryption (browser storage)', () => {
  const recovery = newRecoveryKey()
  beforeEach(async () => {
    localStorage.clear()
    restart()
    await setRemembered(false).catch(() => {})
    const project = createProjectFromTemplate('blank', 'The Ember Lantern', '')
    const id = project.chapterOrder[0]
    project.chapters[id] = chapter(id, 'Mira left.')
    await state().createProject(project, 'localStorage')
    await projectRepository.writeBackup('localStorage', '2026-12-03_10-00-00', state().project)
  })

  it('seals everything stored, asks for the password to open, and opens with it', async () => {
    await expect(encryptProject('short', recovery)).rejects.toThrow('Use at least 8 characters.')
    await encryptProject('lantern road', recovery)
    expect(useEncryptionStore.getState().header).toMatchObject({ format: 'inkwell-encryption' })
    expect(stored()).not.toContain('Ember Lantern')
    expect(stored()).not.toContain('Mira left')
    await expect(encryptProject('lantern road', recovery)).rejects.toThrow('already encrypted')

    // Saving goes on sealed.
    state().change((p) => ({ ...p, title: 'The Ember Lantern, revised' }), { label: 'rename' })
    await state().saveNow()
    expect(stored()).not.toContain('revised')

    restart()
    answerUnlock(null)
    await expect(projectRepository.pickAndOpen()).resolves.toBeNull()
    // A wrong password opens nothing (the dialog says so and keeps asking).
    expect(await tryUnlock(useEncryptionStore.getState().header!, 'wrong password', false, false)).toBeNull()
    answerUnlock('lantern road')
    const opened = await projectRepository.pickAndOpen()
    expect(opened?.project.title).toBe('The Ember Lantern, revised')
    expect((await projectRepository.listBackups('localStorage')).length).toBe(1)
    expect((await projectRepository.readBackup('localStorage', '2026-12-03_10-00-00')).title).toBe('The Ember Lantern')
  })

  it('opens with the recovery key, and changes the password', async () => {
    await encryptProject('lantern road', recovery)
    restart()
    answerUnlock(recovery.toLowerCase(), true)
    expect((await projectRepository.pickAndOpen())?.project.title).toBe('The Ember Lantern')

    await expect(changeProjectPassword('not it at all', 'glass marsh')).rejects.toThrow('That isn’t this project’s current password.')
    await changeProjectPassword('lantern road', 'glass marsh')
    restart()
    answerUnlock('glass marsh')
    expect((await projectRepository.pickAndOpen())?.project.title).toBe('The Ember Lantern')
  })

  it('remembers the key on this computer when asked', async () => {
    await encryptProject('lantern road', recovery)
    await setRemembered(true)
    restart()
    // No dialog: the remembered key opens it.
    expect((await projectRepository.pickAndOpen())?.project.title).toBe('The Ember Lantern')
    await setRemembered(false)
    restart()
    answerUnlock(null)
    expect(await projectRepository.pickAndOpen()).toBeNull()
  })

  it('goes back to plain files with the password', async () => {
    await encryptProject('lantern road', recovery)
    await expect(decryptProject('wrong password')).rejects.toThrow('That isn’t this project’s password.')
    await decryptProject('lantern road')
    expect(stored()).toContain('Ember Lantern')
    expect(localStorage.getItem('inkwell:dev-encryption')).toBeNull()
    await refreshEncryption()
    expect(useEncryptionStore.getState().header).toBeNull()
    restart()
    expect((await projectRepository.pickAndOpen())?.project.title).toBe('The Ember Lantern')
  })
})

describe('the keyring', () => {
  beforeEach(() => clearKeyring())

  it('finds a path’s key by the encrypted folder it’s in', async () => {
    const key = await createEncryption('lantern road', newRecoveryKey())
    setRootKey('C:\\Books\\Series\\', key)
    expect(keyForPath('C:/Books/Series/books/b1/chapters/c.json')).toBe(key)
    expect(keyForPath('C:/Books/Series')).toBe(key)
    expect(keyForPath('C:/Books/Series 2/project.json')).toBeNull()
  })

  it('carries the open project’s encryption to its copies and new books, not to other projects', async () => {
    const key = await createEncryption('lantern road', newRecoveryKey())
    setActiveEncryption({ ...key, projectId: 'p1', seriesId: 's1' })
    expect(carriedKey({ id: 'p1' })?.key).toBe(key.key)
    expect(carriedKey({ id: 'p2', series: { id: 's1' } })?.key).toBe(key.key)
    expect(carriedKey({ id: 'p3' })).toBeNull()
    setActiveEncryption(null)
    expect(carriedKey({ id: 'p1' })).toBeNull()
  })

  it('waits for writes in progress, failed ones too', async () => {
    let finish!: () => void
    let fail!: (e: Error) => void
    const order: string[] = []
    void trackWrite(new Promise<void>((r) => (finish = r))).then(() => order.push('write'))
    trackWrite(new Promise<void>((_, f) => (fail = f))).catch(() => order.push('failed'))
    const settled = writesSettled().then(() => order.push('settled'))
    setTimeout(() => {
      finish()
      fail(new Error('disk full'))
    }, 20)
    await settled
    expect(order).toEqual(['write', 'failed', 'settled'])
    await writesSettled()
  })
})
