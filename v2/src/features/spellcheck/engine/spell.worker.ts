/**
 * Web Worker that owns the dictionaries, each loaded the first time it's
 * asked for: the ones that come with Inkwell (fetched from the app's own
 * files) and the ones the writer added (read from IndexedDB). Loading a
 * dictionary and computing suggestions are both too slow for the UI thread.
 *
 * The page sends SpellRequest messages; the worker answers each with a
 * SpellResponse carrying the same id. Requests that arrive before the
 * dictionary has loaded wait for it.
 */
// `no-inline`: small files would otherwise become data: URLs, which the desktop app's CSP blocks for fetch.
import caAff from '@dictionaries/ca/index.aff?url&no-inline'
import caDic from '@dictionaries/ca/index.dic?url&no-inline'
import daAff from '@dictionaries/da/index.aff?url&no-inline'
import daDic from '@dictionaries/da/index.dic?url&no-inline'
import enGbAff from '@dictionaries/en-gb/index.aff?url&no-inline'
import enGbDic from '@dictionaries/en-gb/index.dic?url&no-inline'
import enAff from '@dictionaries/en/index.aff?url&no-inline'
import enDic from '@dictionaries/en/index.dic?url&no-inline'
import esAff from '@dictionaries/es/index.aff?url&no-inline'
import esDic from '@dictionaries/es/index.dic?url&no-inline'
import frAff from '@dictionaries/fr/index.aff?url&no-inline'
import frDic from '@dictionaries/fr/index.dic?url&no-inline'
import nlAff from '@dictionaries/nl/index.aff?url&no-inline'
import nlDic from '@dictionaries/nl/index.dic?url&no-inline'
import plAff from '@dictionaries/pl/index.aff?url&no-inline'
import plDic from '@dictionaries/pl/index.dic?url&no-inline'
import ptPtAff from '@dictionaries/pt-pt/index.aff?url&no-inline'
import ptPtDic from '@dictionaries/pt-pt/index.dic?url&no-inline'
import ptAff from '@dictionaries/pt/index.aff?url&no-inline'
import ptDic from '@dictionaries/pt/index.dic?url&no-inline'
import ruAff from '@dictionaries/ru/index.aff?url&no-inline'
import ruDic from '@dictionaries/ru/index.dic?url&no-inline'
import svAff from '@dictionaries/sv/index.aff?url&no-inline'
import svDic from '@dictionaries/sv/index.dic?url&no-inline'
import { createSpellCore, type SpellCore } from './hunspellCore'
import { readOwnDictionary } from './ownDictionaries'
import type { BuiltinLanguage, SpellLanguage, SpellRequest, SpellResponse } from './types'

const FILES: Record<BuiltinLanguage, [aff: string, dic: string]> = {
  'en-US': [enAff, enDic],
  'en-GB': [enGbAff, enGbDic],
  es: [esAff, esDic],
  fr: [frAff, frDic],
  'pt-BR': [ptAff, ptDic],
  'pt-PT': [ptPtAff, ptPtDic],
  nl: [nlAff, nlDic],
  sv: [svAff, svDic],
  da: [daAff, daDic],
  pl: [plAff, plDic],
  ca: [caAff, caDic],
  ru: [ruAff, ruDic],
}
const cores = new Map<SpellLanguage, Promise<SpellCore>>()

async function download(url: string): Promise<string> {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`Dictionary download failed (${r.status})`)
  return r.text()
}

async function files(lang: SpellLanguage): Promise<[aff: string, dic: string]> {
  if (lang.startsWith('own:')) {
    const own = await readOwnDictionary(lang.slice(4))
    if (!own) throw new Error('That dictionary isn’t on this computer.')
    return [own.aff, own.dic]
  }
  const [aff, dic] = FILES[lang as BuiltinLanguage] ?? FILES['en-US']
  return Promise.all([download(aff), download(dic)])
}

/** A dictionary, loaded the first time it's needed. */
function load(lang: SpellLanguage): Promise<SpellCore> {
  let core = cores.get(lang)
  if (!core) {
    core = files(lang).then(([aff, dic]) => createSpellCore(aff, dic))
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
    if (req.type === 'forget') {
      const core = cores.get(req.lang)
      cores.delete(req.lang)
      if (core) (await core.catch(() => null))?.dispose()
      return reply({ id: req.id, ok: true, result: [] })
    }
    const core = await load(req.lang)
    if (req.type === 'check') {
      reply({ id: req.id, ok: true, result: req.words.filter((w) => !core.correct(w)) })
    } else {
      reply({ id: req.id, ok: true, result: core.suggest(req.word, req.limit) })
    }
  } catch (err) {
    reply({ id: req.id, ok: false, error: err instanceof Error ? err.message : String(err) })
  }
}
