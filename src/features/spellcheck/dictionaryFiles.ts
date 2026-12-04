/**
 * Reading a Hunspell dictionary the writer chose (Spelling → Add a
 * dictionary…): a LibreOffice extension (.oxt), a Firefox/Thunderbird one
 * (.xpi) or a .zip, which may hold several, or a lone `.aff` and `.dic` pair.
 *
 * Hunspell files come in many encodings (the `.aff` file's `SET` line says
 * which). Inkwell keeps them all as UTF-8, so each is decoded and its `SET`
 * line rewritten.
 */
import { unzipSync } from 'fflate'
import { ownDictionaryName } from './languages'

/** A dictionary ready to keep: its id, name and files as UTF-8 text. */
export interface ReadDictionary {
  /** From the file name, e.g. `de_DE_frami`. */
  id: string
  /** e.g. "German (Germany)". */
  name: string
  aff: string
  dic: string
}

/** The `.aff` file's declared encoding (Hunspell's default is ISO 8859-1). */
export function affEncoding(aff: Uint8Array): string {
  // The SET line is ASCII whatever the encoding, so reading the bytes as Latin-1 is safe.
  const head = new TextDecoder('latin1').decode(aff.subarray(0, 64 * 1024))
  return /^﻿?[ \t]*SET[ \t]+(\S+)/m.exec(head)?.[1] ?? 'ISO8859-1'
}

/** A TextDecoder label for a Hunspell encoding name: `ISO8859-15` → `iso-8859-15`, `microsoft-cp1251` → `windows-1251`. */
export function decoderLabel(encoding: string): string {
  const e = encoding.trim().toLowerCase()
  const iso = /^iso-?8859-?(\d+)$/.exec(e)
  if (iso) return `iso-8859-${iso[1]}`
  const cp = /^(?:microsoft-)?cp-?(\d+)$/.exec(e)
  if (cp) return `windows-${cp[1]}`
  if (e === 'tis620' || e === 'tis-620') return 'tis-620'
  return e
}

function decoder(encoding: string): TextDecoder {
  try {
    return new TextDecoder(decoderLabel(encoding))
  } catch {
    throw new Error(`The dictionary is in an encoding Inkwell can’t read (${encoding}).`)
  }
}

/** The file's base name without folders or extension: `dicts/de_DE.aff` → `de_DE`. */
const baseOf = (path: string) => (path.split(/[\\/]/).pop() ?? path).replace(/\.[^.]+$/, '')

/** A dictionary id from a file name: letters, digits, `_` and `-` only. */
export const dictionaryId = (fileName: string) => baseOf(fileName).replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 60) || 'dictionary'

/**
 * One dictionary from its two files, decoded and marked UTF-8.
 * @param name - Either file's name (for the id and name).
 * @throws if the word list isn't a Hunspell one or the encoding is unknown.
 */
export function readDictionaryPair(name: string, aff: Uint8Array, dic: Uint8Array): ReadDictionary {
  const encoding = affEncoding(aff)
  const utf8 = /^utf-?8$/i.test(encoding)
  const text = decoder(encoding)
  const strip = (s: string) => s.replace(/^﻿/, '')
  let affText = strip(text.decode(aff))
  const dicText = strip(text.decode(dic))
  // A Hunspell word list starts with its (approximate) word count.
  if (!/^\s*\d+/.test(dicText)) throw new Error(`“${baseOf(name)}.dic” isn’t a Hunspell word list.`)
  if (!utf8) {
    affText = /^[ \t]*SET[ \t]+\S+/m.test(affText) ? affText.replace(/^[ \t]*SET[ \t]+\S+/m, 'SET UTF-8') : `SET UTF-8\n${affText}`
    // Single-byte flags (the default) can be letters like "é", which become two bytes in UTF-8: keep them one flag each.
    if (!/^[ \t]*FLAG[ \t]+\S+/m.test(affText)) affText = affText.replace(/^SET UTF-8/m, 'SET UTF-8\nFLAG UTF-8')
  }
  const id = dictionaryId(name)
  return { id, name: ownDictionaryName(id), aff: affText, dic: dicText }
}

/**
 * Every dictionary in an extension or zip: each `.aff` with a `.dic` of the
 * same name beside it. Hyphenation and thesaurus files are left out.
 * @throws if the file isn't a zip or holds no dictionary.
 */
export function dictionariesInPackage(fileName: string, bytes: Uint8Array): ReadDictionary[] {
  let files: Record<string, Uint8Array>
  try {
    files = unzipSync(bytes, { filter: (f) => /\.(aff|dic)$/i.test(f.name) })
  } catch {
    throw new Error(`“${fileName}” isn’t an extension or zip Inkwell can read.`)
  }
  const found: ReadDictionary[] = []
  for (const path of Object.keys(files).sort()) {
    if (!/\.aff$/i.test(path)) continue
    const stem = path.slice(0, -4)
    const dic = Object.keys(files).find((p) => p.toLowerCase() === `${stem}.dic`.toLowerCase())
    if (dic) found.push(readDictionaryPair(path, files[path], files[dic]))
  }
  if (!found.length) throw new Error(`No spelling dictionary in “${fileName}”.`)
  return found
}
