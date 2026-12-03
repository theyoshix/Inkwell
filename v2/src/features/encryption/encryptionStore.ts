/**
 * Project encryption, opt-in (File → Encryption…): turning it on and off,
 * changing the password, unlocking a project as it opens, and remembering
 * its key on this computer (the OS keychain) when the writer asks.
 *
 * Turning it on writes `encryption.json` first and then seals every file;
 * turning it off opens every file and then removes `encryption.json`. Either
 * way a project stopped half-way still opens (plain files read as they are).
 */
import { create } from 'zustand'
import { useProjectStore } from '@/features/project/projectStore'
import { projectRepository } from '@/features/project/repository'
import {
  changePassword,
  createEncryption,
  exportDataKey,
  importRememberedKey,
  keyFits,
  passwordProblem,
  unlockWithPassword,
  unlockWithRecoveryKey,
  type EncryptionHeader,
  type ProjectKey,
} from '@/lib/crypto/sealing'
import { getSecret, setSecret } from '@/lib/platform/secrets'
import { keyForRoot, setActiveEncryption, setRootKey, setUnlockHandler, writesSettled, type UnlockRequest } from './keyring'

interface EncryptionState {
  /** File → Encryption… is open. */
  open: boolean
  /** The open project's encryption: null when it's plain, undefined until looked up. */
  header?: EncryptionHeader | null
  /** Its key is remembered on this computer. */
  remembered: boolean
  /** A project being opened, waiting for its password. */
  unlock: (UnlockRequest & { resolve: (key: ProjectKey | null) => void }) | null
  show: () => void
  close: () => void
}

/** File → Encryption… and the Unlock dialog. */
export const useEncryptionStore = create<EncryptionState>()((set) => ({
  open: false,
  remembered: false,
  unlock: null,
  show: () => {
    set({ open: true, header: undefined })
    void refreshEncryption()
  },
  close: () => set({ open: false }),
}))

/** Where the open project's encryption.json goes, or null when it has no folder yet. */
function openRoot(): string | null {
  const { project, location } = useProjectStore.getState()
  return location ? projectRepository.encryptionRootOf(location, !!project.series) : null
}

const secretName = (header: EncryptionHeader) => `project-key:${header.id}`

/** Look up whether the open project is encrypted, and whether its key is remembered. */
export async function refreshEncryption(): Promise<void> {
  const root = openRoot()
  const header = root ? await projectRepository.readEncryption(root) : null
  const remembered = header ? (await getSecret(secretName(header)).catch(() => null)) !== null : false
  useEncryptionStore.setState({ header, remembered })
}

/** The open project's key, which it must have (it was unlocked to open). */
function openKey(): { root: string; key: ProjectKey } {
  const root = openRoot()
  const key = root ? keyForRoot(root) : null
  if (!root || !key) throw new Error('This project isn’t encrypted.')
  return { root, key }
}

/** Save the open project, or say why it couldn't be. */
async function saveFirst() {
  const store = useProjectStore.getState()
  await store.saveNow()
  if (useProjectStore.getState().saveState === 'error') throw new Error(`The project couldn’t be saved first: ${useProjectStore.getState().saveError ?? 'unknown error'}`)
}

/** Note the open project's key as its root's and as the active one. */
function adoptKey(root: string, key: ProjectKey | null) {
  const { project } = useProjectStore.getState()
  setRootKey(root, key)
  setActiveEncryption(key ? { ...key, projectId: project.id, seriesId: project.series?.id } : null)
}

/**
 * Encrypt the open project (for a series, the whole series) with a password
 * and the recovery key the writer has kept.
 * @throws if it has no folder, is already encrypted, or the password won't do.
 */
export async function encryptProject(password: string, recoveryKey: string): Promise<void> {
  const problem = passwordProblem(password)
  if (problem) throw new Error(problem)
  const root = openRoot()
  if (!root) throw new Error('Save the project in a folder first (File → Save as…).')
  if (await projectRepository.readEncryption(root)) throw new Error('This project is already encrypted.')
  await saveFirst()
  const key = await createEncryption(password, recoveryKey)
  // encryption.json first: from here on every file written is sealed, and the project asks for its password.
  await projectRepository.writeEncryption(root, key.header)
  adoptKey(root, key)
  // Writes begun before still write plain: let them land, then seal everything. (Saves from here on seal
  // as they go, so files already sealed are opened with the same key.)
  await writesSettled()
  await projectRepository.rewriteFiles(root, key.key, key.key)
  await refreshEncryption()
}

/**
 * Make the open project plain again.
 * @throws if the password is wrong.
 */
export async function decryptProject(password: string): Promise<void> {
  const { root, key } = openKey()
  if (!(await unlockWithPassword(key.header, password))) throw new Error('That isn’t this project’s password.')
  await saveFirst()
  // Files written from here on are plain; then every sealed one is opened, then encryption.json goes.
  adoptKey(root, null)
  // A write begun before (the backup after a save, say) may still seal: let it land first.
  await writesSettled()
  await projectRepository.rewriteFiles(root, key.key, null)
  await projectRepository.writeEncryption(root, null)
  await setSecret(secretName(key.header), '').catch(() => {})
  await refreshEncryption()
}

/**
 * Change the open project's password (its recovery key still works).
 * @throws if the current password is wrong or the new one won't do.
 */
export async function changeProjectPassword(current: string, next: string): Promise<void> {
  const problem = passwordProblem(next)
  if (problem) throw new Error(problem)
  const { root, key } = openKey()
  if (!(await unlockWithPassword(key.header, current))) throw new Error('That isn’t this project’s current password.')
  const header = await changePassword(key, next)
  await projectRepository.writeEncryption(root, header)
  adoptKey(root, { key: key.key, header })
  await refreshEncryption()
}

/** Remember the open project's key on this computer, or forget it. */
export async function setRemembered(remember: boolean): Promise<void> {
  const { key } = openKey()
  await setSecret(secretName(key.header), remember ? await exportDataKey(key.key) : '')
  useEncryptionStore.setState({ remembered: remember })
}

/** A key remembered on this computer for this project, if it still fits. */
async function rememberedKey(header: EncryptionHeader): Promise<CryptoKey | null> {
  const text = await getSecret(secretName(header)).catch(() => null)
  const key = text ? await importRememberedKey(text) : null
  return key && (await keyFits(header, key)) ? key : null
}

/**
 * Unlock a project being opened (the Unlock dialog's OK).
 * @param secret - The password, or the recovery key when `recovery` is set.
 * @returns the key, or null when the secret is wrong.
 */
export async function tryUnlock(header: EncryptionHeader, secret: string, recovery: boolean, remember: boolean): Promise<ProjectKey | null> {
  const key = recovery ? await unlockWithRecoveryKey(header, secret) : await unlockWithPassword(header, secret)
  if (!key) return null
  if (remember) await setSecret(secretName(header), await exportDataKey(key)).catch(() => {})
  return { key, header }
}

// Opening an encrypted project: a remembered key, else the Unlock dialog.
setUnlockHandler(async (request) => {
  const remembered = await rememberedKey(request.header)
  if (remembered) return { key: remembered, header: request.header }
  return new Promise((resolve) => useEncryptionStore.setState({ unlock: { ...request, resolve } }))
})
