# Spellcheck

Code: [`src/features/spellcheck/`](../../src/features/spellcheck/).
Design background: [plans/spellcheck.md](../plans/spellcheck.md).

Spelling is checked locally and offline, as you type, with themed squiggles
and a themed suggestions menu. Grammar and style checking by Lunaris is the
second layer, run on request: see
[Proofreading](lunaris-and-ai.md#proofreading).

## Pieces

| File | Job |
|---|---|
| `tokenize.ts` | Split text into words with offsets; decide which words are worth checking; normalize apostrophes; match suggestion case. Pure functions, unit-tested. |
| `engine/hunspellCore.ts` | Wraps [hunspell-wasm](https://github.com/rotemdan/hunspell-wasm) (Hunspell itself, compiled to WebAssembly): `correct`, `suggest`, `dispose`. |
| `engine/spell.worker.ts` | Web Worker that loads each dictionary the first time it's asked for and answers check/suggest/forget requests off the UI thread. |
| `engine/workerChecker.ts` | `spellChecker`: the `SpellChecker` interface on top of the worker (request ids, errors, lazy start). |
| `engine/ownDictionaries.ts` | Dictionaries the writer added, in IndexedDB (read by the page and the worker). |
| `languages.ts` | The dictionaries that come with Inkwell (names, credits) and names for added ones. |
| `dictionaryFiles.ts` | Reading a dictionary the writer chose: extensions and zips, `.aff`/`.dic` pairs, other encodings. |
| `dictionariesStore.ts`, `DictionariesPanel.tsx` | Listing, adding (Add a dictionary…) and removing added dictionaries. |
| `spellStore.ts` | On/off setting, personal dictionary, session ignore list, and `isExtraWord` (the codex, project dictionary and personal lists). |
| `spellcheckExtension.ts` | TipTap extension: finds words, asks the checker, draws squiggles as ProseMirror decorations. |
| `menuContributions.ts` | Suggestions, Ignore and Add-to-dictionary at the top of the editor's right-click menu. |

## Flow

```
typing ──(350 ms pause)──► collectWords(doc)
                             │ words not in the session cache
                             ▼
                      spellChecker.check(batch) ──► worker ──► Hunspell
                             │ results cached per word
                             ▼
     decorations for words that are misspelled AND not extra words
```

- Each distinct word is checked once per session; the cache is shared by all chapters.
- The word at the cursor isn't flagged while you're typing it. Moving the
  cursor away triggers a check right away.
- Decorations are mapped through edits, so squiggles follow the text between checks.
- Changing a dictionary, the codex or the on/off setting re-runs the check
  immediately. These run against the cache, so they're fast.

## What counts as correct

A word passes if the dictionary accepts it (Hunspell rules, so sentence-case
"The" is fine) **or** it's an extra word, matched case-insensitively:

- any word in any codex entry's name or aliases (and their possessives:
  "Mira's" passes if "Mira" is a codex name),
- the project dictionary: `project.dictionary`, saved in `project.json`,
- the personal dictionary: localStorage `inkwell:spellcheck`, all projects,
- the session ignore list.

Skipped entirely: single letters, ALL-CAPS words, words with capitals
inside (iPhone), and anything touching a digit (3rd, 1920s). Apostrophes
and the Catalan middle dot join a word (l'homme, col·lecció), and Hunspell
handles the elisions.

## Languages

Each book is checked in its own language, chosen under Story → Check → House style
(`HouseStyle.language`, absent for English; English then uses `spelling`,
American or British). `spellLanguage(project)` turns that into a
`SpellLanguage`, which every check and suggest request carries. The worker
loads each language the first time it's asked for, and the extension keeps a
results cache per language. A language that isn't known (a typo in
`project.json`) counts as English.

For a book not in English, the dialog hides the English-only rows (spelling,
Oxford comma), and `styleRules` tells proofreading and the companion the
book's language instead of English spelling rules.

### Dictionaries that come with Inkwell

| Language | Code | Package | Source, license used |
|---|---|---|---|
| English (American) | `en-US` | `dictionary-en` | SCOWL, MIT and BSD |
| English (British) | `en-GB` | `dictionary-en-gb` | SCOWL, MIT and BSD |
| Catalan | `ca` | `dictionary-ca` | Softcatalà, LGPL 2.1 or later |
| Danish | `da` | `dictionary-da` | Stavekontrolden, MPL 1.1 |
| Dutch | `nl` | `dictionary-nl` | OpenTaal, BSD 3-Clause |
| French | `fr` | `dictionary-fr` | Grammalecte, MPL 2.0 |
| Polish | `pl` | `dictionary-pl` | Polish OpenOffice.org project, MPL |
| Portuguese (Brazil) | `pt-BR` | `dictionary-pt` | VERO, MPL |
| Portuguese (Portugal) | `pt-PT` | `dictionary-pt-pt` | Natura (Universidade do Minho), MPL 1.1 |
| Russian | `ru` | `dictionary-ru` | Alexander I. Lebedev, BSD 3-Clause |
| Spanish | `es` | `dictionary-es` | RLA-ES, MPL 1.1 or later |
| Swedish | `sv` | `dictionary-sv` | Göran Andersson, LGPL 3.0 |

Each package carries its full license file. Dictionaries only available
under the GPL (German, Italian, Norwegian among them) aren't bundled; writers
add them themselves (below). The credits are in `BUILTIN_DICTIONARIES`, and
the House style dialog shows the current one.

The packages only export a Node loader, so `vite.config.ts` aliases
`@dictionaries/<code>/…` to `node_modules/dictionary-<code>/…`. The worker
imports both files of each with `?url&no-inline` and fetches them the first
time the language is used (from 3 KB to 4.7 MB per file). `no-inline` matters:
Vite would turn small files into `data:` URLs, which the desktop CSP blocks
for fetch.

**Add a bundled language**: install its `dictionary-xx` package (check the
license allows shipping it), import its files in the worker's `FILES`, add
its code to `BuiltinLanguage` and an entry to `BUILTIN_DICTIONARIES`, and
add a case to the tests.

### Dictionaries the writer adds

Settings → Writing → Spelling, or Add a dictionary… in House style, takes:

- a dictionary extension (`.oxt` from LibreOffice, `.xpi` from Firefox or
  Thunderbird) or a `.zip`: every `.aff` with a `.dic` of the same name is
  added (hyphenation and thesaurus files are left out);
- a `.aff` or `.dic` file: in the desktop app its partner is read from the
  same folder; in the browser preview a second file browser asks for it.

`dictionaryFiles.ts` reads the files. The id comes from the file name
(`de_DE_frami`), and the name from the locale at its start ("German
(Germany)"; the id itself when it names no language). Hunspell files come in
many encodings, so each is decoded by its `SET` line and kept as UTF-8, with
`SET UTF-8` (and `FLAG UTF-8` when the flags were single bytes, so a flag
like `é` stays one flag).

They're kept on this computer, for every book, in IndexedDB
(`inkwell-dictionaries`: `info` and `files`), because a word list is
megabytes. The worker reads them from there itself. A book in an added
language stores `own:<id>`; on a computer without that dictionary, the book
isn't spellchecked and House style says so. Adding one with the same id
replaces it, and adding or removing one tells the worker to drop it
(`forget`) and the extension to drop its cached answers.

## Why Hunspell in WebAssembly

The first engine was nspell (Hunspell's rules reimplemented in JavaScript).
It's fine for English but builds every word form up front: French took 2 s
and 430 MB, Portuguese over 10 minutes. Hunspell itself, compiled to
WebAssembly, loads every bundled dictionary in 30 to 190 ms. The plan
preferred a Rust engine (the `spellbook` crate); the worker works the same
in the desktop app and the browser preview and needs no Rust code. Because
everything goes through the `SpellChecker` interface, switching to a Tauri
command later means writing one new file.

WebAssembly needs `'wasm-unsafe-eval'` in the desktop CSP's `script-src`.
`hunspell-wasm` finds `hunspell.wasm` beside its loader, so it's excluded from
Vite's dependency pre-bundling, and the worker is built as an ES module
(`worker.format: 'es'`) because the loader is a dynamic import.

## Menu integration

The editor's right-click menu collects contributions from the `editor` slot
(see [ui-and-theming.md](ui-and-theming.md#menus-from-other-features)).
Spellcheck registers with `placement: 'top'` and an async builder. It looks up
the squiggle under the pointer (`misspellingAt`), awaits suggestions, and
returns its entries. A replacement is only applied if the word at that range
hasn't changed since the menu opened.

The webview's own spellcheck is switched off on the manuscript
(`spellcheck="false"`), so there's one set of squiggles. Other text fields
(titles, codex inspector) still have the webview's squiggles without its menu;
extending this extension to inputs is a follow-up.
