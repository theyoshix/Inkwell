# Plan: spelling and grammar

Status: **both layers built.** Spelling: [guides/spellcheck.md](../guides/spellcheck.md).
Grammar and style: [Proofreading in guides/lunaris-and-ai.md](../guides/lunaris-and-ai.md#proofreading).
This page is kept for the reasoning behind the design.

## What v1 did and why it doesn't carry over

v1 had no spellchecker as such. The "Grammar" button sent the whole chapter to
the LLM (`analyze_prose`), got back a list of `{text, message, replacements}`,
and highlighted issues by string-replacing the chapter's HTML into a separate
"underlay" layer. Problems:

- Highlighting by string match marks every copy of a repeated word, and it
  breaks as soon as the text changes.
- It costs a full model call per check, is slow on local models, and does nothing offline.
- Spelling, which is a solved problem, was waiting on the slowest part of the system.

## What the webview gives us, and why it isn't enough

WebView2 (Chromium) underlines misspellings in `contenteditable` with
`spellcheck="true"`, which is on today. But its suggestions only appear in the
**native** context menu, which we now block, and there's no JavaScript API to
read them. It also can't be themed. So the squiggles are free, but the fixes need our own engine.

## Proposal: two layers

### 1. Spelling: local, instant, offline

- **Engine**: Hunspell-format dictionaries, checked off the UI thread.
  *Built with nspell in a Web Worker instead of Rust; the guide explains why.*
  - Preferred: a Rust command using the `spellbook` crate (a Hunspell-compatible
    checker written in Rust). It's fast, dictionaries stay out of the JS bundle,
    and it only runs in the desktop app.
  - Browser-preview fallback: `nspell` in a Web Worker, or simply no
    spellcheck in the preview.
  - Both sit behind one `SpellChecker` interface (`check(words)`,
    `suggest(word)`), like the project repository.
- **Dictionaries**: en_US / en_GB to start (check each dictionary's license
  before bundling). Plus:
  - every codex name and alias, added automatically (so "Hollowmere" is never flagged),
  - a **project dictionary** stored in `project.json`,
  - a **personal dictionary** in app settings.
- **Editor integration**: a TipTap extension that checks changed paragraphs
  after a short pause and draws **ProseMirror decorations**: a themed wavy
  underline using a `--spell-error` token. Decorations follow edits exactly,
  unlike v1's underlay.
- **Right-click on a flagged word** puts our own section at the top of the
  editor menu: the first five suggestions, then "Ignore", "Add to project
  dictionary" and "Add to my dictionary". It uses the existing `editor` menu
  slot, so it needs no new menu code.
- Turn the webview's own `spellcheck` off once this works, so there's one set of squiggles.

### 2. Grammar and style: Lunaris, on request

- "Proofread selection" and "Proofread chapter" actions. The model returns
  JSON issues: `{ quote, message, replacement? }`.
- Each `quote` is located inside the paragraph it came from, by text search
  plus the surrounding words, and turned into a decoration with a different
  color and token. Issues that can't be located are listed in the Lunaris
  panel instead of being guessed.
- Right-click or click an issue to **Accept**, which applies the replacement as
  one undoable step, or **Dismiss**.
- Codex context is included, so names and invented words aren't "corrected".
- Validate the JSON and tolerate small local models that wrap it in prose.

### Later, if needed

LanguageTool is a stronger rule-based grammar checker, but it needs Java or a
server. Consider it only if model-based proofreading proves too inconsistent.

## Open questions

- Which languages and variants at launch?
- Do squiggles appear while typing, or only after a pause? A pause is the usual
  choice; checking mid-word is distracting.
- Should the project dictionary be shared with Lunaris's context?
