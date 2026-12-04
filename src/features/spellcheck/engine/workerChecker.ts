import type { SpellChecker, SpellRequest, SpellResponse } from './types'

/** Distributes Omit over the request union, so each variant keeps its own fields. */
type WithoutId<T> = T extends unknown ? Omit<T, 'id'> : never

type Pending = { resolve: (r: string[]) => void; reject: (e: Error) => void }

/**
 * SpellChecker backed by spell.worker.ts. The worker (and the dictionary
 * download) starts on the first request, not at app start.
 */
export function createWorkerChecker(): SpellChecker {
  let worker: Worker | null = null
  let nextId = 1
  const pending = new Map<number, Pending>()

  const ensureWorker = () => {
    if (worker) return worker
    worker = new Worker(new URL('./spell.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e: MessageEvent<SpellResponse>) => {
      const p = pending.get(e.data.id)
      if (!p) return
      pending.delete(e.data.id)
      if (e.data.ok) p.resolve(e.data.result)
      else p.reject(new Error(e.data.error))
    }
    worker.onerror = (e) => {
      // A crashed worker fails everything in flight; the next request starts a fresh one.
      for (const p of pending.values()) p.reject(new Error(e.message || 'Spell worker failed'))
      pending.clear()
      worker?.terminate()
      worker = null
    }
    return worker
  }

  const request = (msg: WithoutId<SpellRequest>) =>
    new Promise<string[]>((resolve, reject) => {
      const id = nextId++
      pending.set(id, { resolve, reject })
      ensureWorker().postMessage({ ...msg, id } as SpellRequest)
    })

  return {
    check: (words, lang = 'en-US') => (words.length ? request({ type: 'check', words, lang }) : Promise.resolve([])),
    suggest: (word, limit = 6, lang = 'en-US') => request({ type: 'suggest', word, limit, lang }),
    // Nothing to forget before the worker has started.
    forget: async (lang) => {
      if (worker) await request({ type: 'forget', lang })
    },
  }
}

/** The app's shared checker. One worker serves every chapter. */
export const spellChecker: SpellChecker = createWorkerChecker()
