/**
 * The dictionaries the writer added, for the House style and Settings
 * dialogs: listing them, adding one (Add a dictionary…) and removing one.
 * They're kept on this computer for every book (engine/ownDictionaries.ts).
 */
import { create } from 'zustand'
import { joinPath, parentOf, readChosenFile } from '@/lib/platform/fileSystem'
import { browseForFile } from '@/ui/files/fileBrowserStore'
import { dictionariesInPackage, readDictionaryPair, type ReadDictionary } from './dictionaryFiles'
import { listOwnDictionaries, removeOwnDictionary, saveOwnDictionary, type OwnDictionaryInfo } from './engine/ownDictionaries'
import { spellChecker } from './engine/workerChecker'

interface DictionariesState {
  /** The added dictionaries by name, or null until they've been looked up. */
  own: OwnDictionaryInfo[] | null
  /** Why they couldn't be listed. */
  error?: string
}

/** The added dictionaries (the spellchecker re-checks when they change). */
export const useDictionariesStore = create<DictionariesState>()(() => ({ own: null }))

const reason = (err: unknown) => (err instanceof Error ? err.message : String(err))

/** Look up the added dictionaries. */
export async function loadOwnDictionaries(): Promise<void> {
  try {
    useDictionariesStore.setState({ own: await listOwnDictionaries(), error: undefined })
  } catch (err) {
    useDictionariesStore.setState({ own: [], error: reason(err) })
  }
}

/**
 * Keep dictionaries read from the writer's files. One with an id already
 * added replaces it; a name already used by another gets its id added.
 * @returns what was added.
 */
export async function addDictionaries(found: ReadDictionary[]): Promise<OwnDictionaryInfo[]> {
  const before = await listOwnDictionaries()
  const added: OwnDictionaryInfo[] = []
  for (const d of found) {
    const taken = [...before, ...added].some((o) => o.id !== d.id && o.name === d.name)
    const info: OwnDictionaryInfo = { id: d.id, name: taken ? `${d.name} (${d.id})` : d.name, addedAt: new Date().toISOString() }
    await saveOwnDictionary(info, { aff: d.aff, dic: d.dic })
    // A replaced dictionary still loaded in the worker would keep being used.
    await spellChecker.forget(`own:${d.id}`).catch(() => {})
    added.push(info)
  }
  await loadOwnDictionaries()
  return added
}

/** Remove an added dictionary from this computer. */
export async function removeDictionary(id: string): Promise<void> {
  await removeOwnDictionary(id)
  await spellChecker.forget(`own:${id}`).catch(() => {})
  await loadOwnDictionaries()
}

const PACKAGE = /\.(oxt|xpi|zip)$/i
const EXTENSIONS = ['oxt', 'xpi', 'zip', 'aff', 'dic']

/** The other half of an .aff/.dic pair: `de_DE.aff` → `de_DE.dic`. */
const otherHalf = (name: string) => name.replace(/\.(aff|dic)$/i, (_, ext: string) => (ext.toLowerCase() === 'aff' ? '.dic' : '.aff'))

/** The pair's two files, the chosen one's partner read from beside it. */
async function readPairBeside(path: string, name: string, bytes: Uint8Array): Promise<ReadDictionary> {
  const folder = parentOf(path)
  const other = otherHalf(name)
  let otherBytes: Uint8Array
  try {
    otherBytes = await readChosenFile(folder ? joinPath(folder, other) : other)
  } catch {
    throw new Error(`“${other}” needs to be in the same folder.`)
  }
  return /\.aff$/i.test(name) ? readDictionaryPair(name, bytes, otherBytes) : readDictionaryPair(other, otherBytes, bytes)
}

/** What's in a chosen file, for the file browser's line under the list. */
async function readChosen(file: { name: string; path: string; bytes: Uint8Array }): Promise<ReadDictionary[] | null> {
  if (PACKAGE.test(file.name)) return dictionariesInPackage(file.name, file.bytes)
  // Picked in the browser preview: no folder to find the partner in.
  if (!file.path) return null
  return [await readPairBeside(file.path, file.name, file.bytes)]
}

/**
 * Spelling → Add a dictionary…: choose a dictionary extension (.oxt, .xpi,
 * .zip) or a Hunspell .aff or .dic file, and keep what's in it.
 * @returns what was added, or null if cancelled.
 */
export async function chooseDictionary(): Promise<OwnDictionaryInfo[] | null> {
  const chosen = await browseForFile({
    title: 'Add a dictionary',
    extensions: EXTENSIONS,
    filterName: 'Spelling dictionaries',
    confirmLabel: 'Add',
    describe: async (f) => {
      const found = await readChosen(f)
      return found ? found.map((d) => d.name).join(', ') : `Choose its ${otherHalf(f.name).split('.').pop()} file next.`
    },
  })
  if (!chosen) return null
  let found = await readChosen(chosen)
  if (!found) {
    const other = otherHalf(chosen.name)
    const second = await browseForFile({ title: `Choose “${other}”`, extensions: [other.split('.').pop()!.toLowerCase()], filterName: 'Spelling dictionaries', confirmLabel: 'Add' })
    if (!second) return null
    found = [/\.aff$/i.test(chosen.name) ? readDictionaryPair(chosen.name, chosen.bytes, second.bytes) : readDictionaryPair(second.name, second.bytes, chosen.bytes)]
  }
  return addDictionaries(found)
}
