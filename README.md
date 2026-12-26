<p align="center"><img src="src/assets/brand/title-art.webp" alt="Lunaris lying on her bed in plaid pajamas, writing in a book" width="640"></p>

# Inkwell

A desktop writing app for novelists: chapters and a codex of characters,
places and lore, a canvas to lay your story out, and Lunaris, a writing
companion who helps when you ask (with a local model or any OpenAI-compatible
service).

Inkwell 2 is in alpha: a ground-up rewrite in **Tauri 2 + React + TypeScript**,
with a canvas workspace (React Flow) and the TipTap/ProseMirror editor.
Inkwell 1 (Python/pywebview) has been retired; its history is in git.

## Install

Download the latest `Inkwell_x.y.z_x64-setup.exe` from
[Releases](https://github.com/theyoshix/Inkwell/releases) and run it. It
installs for your user only (no admin prompt) and offers updates when a new
version is out.

The installer isn't code-signed yet, so Windows SmartScreen may warn you the
first time: choose **More info**, then **Run anyway**.

## Build and run

```bash
npm install
npm run dev          # browser only (http://localhost:5173), sample project, no file access
npm run tauri dev    # desktop app (needs Rust); real project folders
npm test             # unit tests
npm run typecheck
npm run lint         # oxlint + documentation check
npm run docs         # regenerate docs/api-reference.md
npm run tauri build  # Windows installer (NSIS)
```

In browser mode, local LLM servers must allow CORS. The desktop app sends
requests through Tauri's HTTP plugin, so CORS doesn't apply there.

## Layout

How the code works, in depth: [docs/](docs/README.md). Start with
[docs/architecture.md](docs/architecture.md).

```
src/
  app/                 shell: App (rail | binder/Find | workspace | Lunaris), frameless TitleBar + menus, Settings, base CSS
  ui/                  themed primitives: tooltips (data-tip), menus, Select, Dialog/askText/askConfirm, skins
  domain/types.ts      the data model (Project, Chapter, CodexEntry, Relationship)
  lib/
    platform/          Tauri vs browser detection, fetch that bypasses CORS, window controls
    text/              word counts, doc <-> text, fuzzy matching
  features/
    project/           projectStore (data + autosave), workspaceStore (UI state), repository (disk format)
    binder/            chapter list with drag-to-reorder
    navigation/        global hotkeys (from the keymap), prev/next chapter
    outline/           outline view: chapters as editable rows, word targets
    timeline/          story-order view with codex lanes (who appears where)
    search/            project-wide search & replace (Ctrl+Shift+F)
    stats/             words per day, streaks, goals, stats dialog
    snapshots/         saved versions of chapters
    spellcheck/        spelling as you type (Hunspell dictionary in a worker)
    proofread/         grammar and style notes from Lunaris, underlined in the text (F7)
    export/            Word, PDF, EPUB, Markdown, plain text
    editor/            TipTap ChapterEditor, WriteView, editorBridge (lets AI insert prose)
    canvas/            React Flow workspace: chapter + codex cards, relationship edges
    codex/             inspector for characters, items, locations, factions, lore
    ai/
      providers/       OpenAI-compatible (LM Studio, Ollama, Kobold, Groq, OpenRouter…) + Anthropic, streaming
      context/         context engine: picks relevant codex entries within a token budget
      aiStore.ts       conversation + send pipeline
      actions.ts       Rephrase / Continue / Critique / Brainstorm
    lunaris/           companions (data: Lunaris, Assistant, the writer's own), moods, portraits; renderer slot for Live2D
src-tauri/             thin native shell: fs, dialog, http plugins
```

Rules of thumb:

- One feature per folder. Features talk through stores, never by reaching into each other's components.
- The canvas shows previews only. Writing always happens in the full-size WriteView.
- No native chrome. Never use `title=` tooltips, `<select>`, date inputs, `prompt()`/`confirm()`, or let the native context menu show: use `data-tip="…"`, `Select`, `DatePicker`, `askText`/`askConfirm`, `openContextMenu` from `@/ui`. The window is frameless; the title bar draws its own buttons.
- Colors, shadows and fonts come only from theme tokens (`src/ui/theme/themes.ts`). A new skin is a new token set.
- Features add items to another feature's menu through `contributeToMenu(slot, …)` instead of importing it (Lunaris actions in the editor menu work this way).
- The AI layer sets Lunaris's mood and never renders her. Renderers only read the mood. That way Live2D can be added without changing AI code.

## Project format

```
MyNovel/
  project.json          title, author, chapter order + metadata, canvas positions
  codex.json
  relationships.json
  chapters/<id>.json    TipTap JSON, one file per chapter
```

## Hotkeys

These are the defaults. Every one can be changed in **Settings → Shortcuts**
(Ctrl+/), and menus and tooltips always show the current keys.

| Keys | Action |
|---|---|
| Ctrl+K | Find: jump to a chapter or entry by name, or find passages |
| Ctrl+\ | Show or hide the left panel |
| Alt+↑ / Alt+↓ | Previous / next chapter |
| Ctrl+E | Toggle canvas / writing view |
| Ctrl+S | Save now (autosave runs 1.5s after changes) |
| Ctrl+F / Ctrl+H | Find / find & replace in the open chapter |
| Ctrl+Shift+O | Outline: every chapter with synopsis, status and word targets |
| Ctrl+Shift+L | Timeline: chapters in story order, and who appears where |
| Ctrl+Shift+G | Plot grid: chapters down, plot threads across, a note in each cell |
| Ctrl+Shift+Enter | Focus mode (Esc to leave) |
| Ctrl+Shift+T | Typewriter mode: keep the current line centered |
| Ctrl+Shift+F / Ctrl+Shift+H | Search / search & replace the whole project |
| F7 | Lunaris proofreads the selection, or the whole chapter |
| Ctrl+Shift+E | Export (Word, PDF, EPUB, Markdown, plain text) |
| Ctrl+N / Ctrl+O | New project / open project |
| Ctrl+L | Show or hide Lunaris |
| Ctrl+, | Settings |
| Ctrl+/ | Keyboard shortcuts (in Settings) |
| Right-click | Themed menus on chapters, cards, the canvas and the manuscript |

## What's next

See the [roadmap](docs/plans/roadmap.md).

## License

The code is MIT. Lunaris isn't: her name, character, pictures and models are
reserved, and may only be passed on unchanged as part of Inkwell. See
[LICENSE](LICENSE).

The thesaurus's words come from
[Open English WordNet](https://github.com/globalwordnet/english-wordnet)
(CC BY 4.0), built on Princeton WordNet and trimmed for Inkwell; its licence is
in [LICENSE.txt](src/assets/thesaurus/LICENSE.txt).
