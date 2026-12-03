/**
 * Web Worker that owns the dictionaries (American and British English, each
 * loaded the first time it's asked for). Loading one (~550 KB word list) and
 * computing suggestions are both too slow for the UI thread.
 *
 * The page sends SpellRequest messages; the worker answers each with a
 * SpellResponse carrying the same id. Requests that arrive before the
 * dictionary has loaded wait for it.
 */
// The affix file is tiny: bundle it as text. (As a URL, Vite would inline it as
// a data: URL, which the desktop app's CSP blocks for fetch.)
import affGB from '@dictionaries/en-gb/index.aff?raw'
import dicGB from '@dictionaries/en-gb/index.dic?url'
import affUS from '@dictionaries/en/index.aff?raw'
import dicUS from '@dictionaries/en/index.dic?url'
import { createSpellCore, type SpellCore } from './nspellCore'
import type { SpellLanguage, SpellRequest, SpellResponse } from './types'

const FILES: Record<SpellLanguage, { aff: string; dic: string }> = { 'en-US': { aff: affUS, dic: dicUS }, 'en-GB': { aff: affGB, dic: dicGB } }
const cores = new Map<SpellLanguage, Promise<SpellCore>>()

/** A dictionary, loaded the first time it's needed. */
function load(lang: SpellLanguage): Promise<SpellCore> {
  let core = cores.get(lang)
  if (!core) {
    const { aff, dic } = FILES[lang] ?? FILES['en-US']
    core = fetch(dic)
      .then((r) => {
        if (!r.ok) throw new Error(`Dictionary download failed (${r.status})`)
        return r.text()
      })
      .then((text) => createSpellCore(aff, text))
    // Failures are reported per request below; don't also raise an unhandled rejection.
    core.catch(() => cores.delete(lang))
    cores.set(lang, core)
  }
  return core
}

// The app's TS config uses DOM types, where postMessage needs a target origin; workers don't.
const reply = (msg: SpellResponse) => (self as unknown as { postMessage(m: SpellResponse): void }).postMessage(msg)

self.onmessage = async (e: MessageEvent<SpellRequest>) => {
  const req = e.data
  try {
    const core = await load(req.lang)
    if (req.type === 'check') {
      reply({ id: req.id, ok: true, result: req.words.filter((w) => !core.correct(w)) })
    } else {
      reply({ id: req.id, ok: true, result: core.suggest(req.word, req.limit) })
    }
  } catch (err) {
    reply({ id: req.id, ok: false, error: String(err) })
  }
}
