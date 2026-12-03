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
| `engine/nspellCore.ts` | Wraps [nspell](https://github.com/wooorm/nspell) (Hunspell in JavaScript): `correct` and `suggest`. |
| `engine/spell.worker.ts` | Web Worker that loads the dictionary and answers check/suggest requests off the UI thread. |
| `engine/workerChecker.ts` | `spellChecker`: the `SpellChecker` interface on top of the worker (request ids, errors, lazy start). |
| `spellStore.ts` | On/off setting, personal dictionary, session ignore list, and `isExtraWord` (the codex, project dictionary and personal lists). |
| `spellcheckExtension.ts` | TipTap extension: finds words, asks the checker, draws squiggles as ProseMirror decorations. |
| `menuContributions.ts` | Suggestions, Ignore and Add-to-dictionary at the top of the editor's right-click menu. |

## Flow

```
typing ──(350 ms pause)──► collectWords(doc)
                             │ words not in the session cache
                             ▼
                      spellChecker.check(batch) ──► worker ──► nspell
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
inside (iPhone), and anything touching a digit (3rd, 1920s).

## The dictionary

`dictionary-en` (en_US) and `dictionary-en-gb` (en_GB), both from SCOWL,
license "MIT AND BSD". The book's [house style](canvas-and-writing.md#house-style)
picks one (`spellLanguage`): every check and suggest request carries its
`lang`, the worker loads each language the first time it's asked for, and
the extension keeps a results cache per language, re-checking when the
spelling setting changes. The packages only export a Node loader, so
`vite.config.ts` aliases `@dictionaries/en` and `@dictionaries/en-gb` to
the package folders. The worker imports the small `.aff` file as text and the
550 KB `.dic` file as a URL, which is fetched the first time a check runs.
The `.aff` file isn't imported as a URL because Vite would inline it as a
`data:` URL, and the desktop CSP blocks fetching those.

**Add a language**: install its `dictionary-xx` package, add an alias, add
its files to `FILES` in the worker and its code to `SpellLanguage`, and let
the house style choose it.

## Why nspell in a worker, not Rust

The plan preferred a Rust engine (the `spellbook` crate). The worker works
the same in the desktop app and the browser preview, needs no Rust code, and
is fast enough: checks are batched and cached, and suggestions only run on right-click.
Because everything goes through the `SpellChecker` interface, switching to a
Tauri command later means writing one new file.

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
