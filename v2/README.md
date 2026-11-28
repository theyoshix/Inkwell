# Inkwell v2

Ground-up rewrite of Inkwell: **Tauri 2 + React + TypeScript**, with a canvas
workspace (React Flow), the TipTap/ProseMirror editor, and Lunaris as a
provider-agnostic AI companion. v1 (Python/pywebview) stays in the repo root
until v2 reaches feature parity.

## Run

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
  app/                 shell: App (binder | workspace | Lunaris), frameless TitleBar, app menu/commands, base CSS
  ui/                  themed primitives: tooltips (data-tip), menus, Select, Dialog/askText/askConfirm, skins
  domain/types.ts      the data model (Project, Chapter, CodexEntry, Relationship)
  lib/
    platform/          Tauri vs browser detection, fetch that bypasses CORS, window controls
    text/              word counts, doc <-> text, fuzzy matching
  features/
    project/           projectStore (data + autosave), workspaceStore (UI state), repository (disk format)
    binder/            chapter list with drag-to-reorder
    navigation/        Ctrl+K quick-jump, global hotkeys, prev/next chapter
    editor/            TipTap ChapterEditor, WriteView, editorBridge (lets AI insert prose)
    canvas/            React Flow workspace: chapter + codex cards, relationship edges
    codex/             inspector for characters, items, locations, factions, lore
    ai/
      providers/       OpenAI-compatible (LM Studio, Ollama, Kobold, Groq, OpenRouter…) + Anthropic, streaming
      context/         context engine: picks relevant codex entries within a token budget
      aiStore.ts       conversation + send pipeline
      actions.ts       Rephrase / Continue / Critique / Brainstorm
    lunaris/           persona (data, not code), avatar mood state, renderer slot for future Live2D
src-tauri/             thin native shell: fs, dialog, http plugins
```

Rules of thumb:

- One feature per folder. Features talk through stores, never by reaching into each other's components.
- The canvas shows previews only. Writing always happens in the full-size WriteView.
- No native chrome. Never use `title=` tooltips, `<select>`, `prompt()`/`confirm()`, or let the native context menu show: use `data-tip="…"`, `Select`, `askText`/`askConfirm`, `openContextMenu` from `@/ui`. The window is frameless; the title bar draws its own buttons.
- Colors, shadows and fonts come only from theme tokens (`src/ui/theme/themes.ts`). A new skin is a new token set.
- Features add items to another feature's menu through `contributeToMenu(slot, …)` instead of importing it (Lunaris actions in the editor menu work this way).
- The AI layer sets Lunaris's mood and never renders her. Renderers only read the mood. That way Live2D can be added without changing AI code.

## Project format (v2)

```
MyNovel/
  project.json          title, author, chapter order + metadata, canvas positions
  codex.json
  relationships.json
  chapters/<id>.json    TipTap JSON, one file per chapter
```

## Hotkeys

| Keys | Action |
|---|---|
| Ctrl+K | Quick-jump to any chapter or codex entry |
| Alt+↑ / Alt+↓ | Previous / next chapter |
| Ctrl+E | Toggle canvas / writing view |
| Ctrl+S | Save now (autosave runs 1.5s after changes) |
| Ctrl+N / Ctrl+O | New project / open project |
| Right-click | Themed menus on chapters, cards, the canvas and the manuscript |

## Not built yet

- v1 → v2 importer; more project templates
- Themed file browser / project library ([plan](docs/plans/file-browser.md)); the OS folder picker is used for now
- Grammar and style checking by Lunaris ([plan](docs/plans/spellcheck.md)); spelling is built
- API keys in the OS keychain (they're held in memory for now)
- Export (docx/epub/md/SMF), snapshots, stats, timeline view, find & replace
- Lunaris portrait art / Live2D renderer
