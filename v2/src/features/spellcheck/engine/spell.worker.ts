/**
 * Web Worker that owns the dictionary. Loading it (~550 KB word list) and computing
 * suggestions are both too slow for the UI thread.
 *
 * The page sends SpellRequest messages; the worker answers each with a
 * SpellResponse carrying the same id. Requests that arrive before the
 * dictionary has loaded wait for it.
 */
// The affix file is tiny: bundle it as text. (As a URL, Vite would inline it as
// a data: URL, which the desktop app's CSP blocks for fetch.)
import aff from '@dictionaries/en/index.aff?raw'
import dicUrl from '@dictionaries/en/index.dic?url'
import { createSpellCore, type SpellCore } from './nspellCore'
import type { SpellRequest, SpellResponse } from './types'

const loaded: Promise<SpellCore> = fetch(dicUrl)
  .then((r) => {
    if (!r.ok) throw new Error(`Dictionary download failed (${r.status})`)
    return r.text()
  })
  .then((dic) => createSpellCore(aff, dic))
// Failures are reported per request below; don't also raise an unhandled rejection.
loaded.catch(() => {})

// The app's TS config uses DOM types, where postMessage needs a target origin; workers don't.
const reply = (msg: SpellResponse) => (self as unknown as { postMessage(m: SpellResponse): void }).postMessage(msg)

self.onmessage = async (e: MessageEvent<SpellRequest>) => {
  const req = e.data
  try {
    const core = await loaded
    if (req.type === 'check') {
      reply({ id: req.id, ok: true, result: req.words.filter((w) => !core.correct(w)) })
    } else {
      reply({ id: req.id, ok: true, result: core.suggest(req.word, req.limit) })
    }
  } catch (err) {
    reply({ id: req.id, ok: false, error: String(err) })
  }
}
