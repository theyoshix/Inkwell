/**
 * Dictionaries the writer added (Spelling → Add a dictionary…), kept on this
 * computer in IndexedDB: a word list is megabytes, far more than
 * localStorage holds. Used by the page (to list, add and remove them) and by
 * the spell worker (to load one), which both see the same database.
 *
 * Two stores: `info` (small, listed in the House style dialog) and `files`
 * (the affix rules and word list, read only when the dictionary is loaded).
 */

/** What's shown about an added dictionary. */
export interface OwnDictionaryInfo {
  /** From the file name, e.g. `de_DE_frami`; the book's language is `own:` and this. */
  id: string
  /** e.g. "German (Germany)". */
  name: string
  /** ISO time it was added. */
  addedAt: string
}

/** An added dictionary's files, as text with `SET UTF-8`. */
export interface OwnDictionaryFiles {
  aff: string
  dic: string
}

const DB_NAME = 'inkwell-dictionaries'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('This browser can’t keep dictionaries.'))
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      req.result.createObjectStore('info', { keyPath: 'id' })
      req.result.createObjectStore('files')
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Couldn’t open the dictionaries.'))
  })
}

/** Run `work` in one transaction and resolve with its request's result once committed. */
async function inStores<T>(mode: IDBTransactionMode, work: (tx: IDBTransaction) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await open()
  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction(['info', 'files'], mode)
      const req = work(tx)
      tx.oncomplete = () => resolve(req ? req.result : undefined)
      tx.onerror = () => reject(tx.error ?? new Error('Couldn’t reach the dictionaries.'))
      tx.onabort = () => reject(tx.error ?? new Error('Couldn’t save the dictionary (is the disk full?).'))
    })
  } finally {
    db.close()
  }
}

/** The added dictionaries, by name. */
export async function listOwnDictionaries(): Promise<OwnDictionaryInfo[]> {
  const all = (await inStores<OwnDictionaryInfo[]>('readonly', (tx) => tx.objectStore('info').getAll())) ?? []
  return all.sort((a, b) => a.name.localeCompare(b.name))
}

/** Keep a dictionary (one with the same id is replaced). */
export async function saveOwnDictionary(info: OwnDictionaryInfo, files: OwnDictionaryFiles): Promise<void> {
  await inStores('readwrite', (tx) => {
    tx.objectStore('files').put(files, info.id)
    tx.objectStore('info').put(info)
  })
}

/** An added dictionary's files, or null if it isn't on this computer. */
export async function readOwnDictionary(id: string): Promise<OwnDictionaryFiles | null> {
  return (await inStores<OwnDictionaryFiles>('readonly', (tx) => tx.objectStore('files').get(id))) ?? null
}

/** Remove an added dictionary from this computer. */
export async function removeOwnDictionary(id: string): Promise<void> {
  await inStores('readwrite', (tx) => {
    tx.objectStore('files').delete(id)
    tx.objectStore('info').delete(id)
  })
}
