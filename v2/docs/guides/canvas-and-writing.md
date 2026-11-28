# Canvas, binder and writing

Code: [`canvas/`](../../src/features/canvas/), [`binder/`](../../src/features/binder/),
[`editor/`](../../src/features/editor/), [`navigation/`](../../src/features/navigation/),
[`codex/`](../../src/features/codex/).

## Two views, one workspace

`workspaceStore.view` is either `canvas` or `write`. The binder and the
Lunaris panel stay put; only the middle column changes.

- **Canvas** ([WorkspaceCanvas.tsx](../../src/features/canvas/WorkspaceCanvas.tsx)):
  a React Flow board of chapter and codex cards. It replaces v1's satellite windows.
- **Write** ([WriteView.tsx](../../src/features/editor/WriteView.tsx)): the
  open chapter at full size with title, synopsis, status and previous/next.

## Canvas

- `buildGraph(project)` turns the project into nodes and edges. Cards with
  no saved position get a default layout: chapters in a row, codex entries in
  one row per kind. Dashed edges link chapters in order; solid edges are
  `Relationship`s.
- Dragging a card saves its position (`setCardPosition`), so the layout is
  part of the project.
- The canvas keeps React Flow's own node state for smooth dragging and
  re-syncs from the project whenever the project changes.
- Right-click: card menus (write, zoom, pin, delete) and a canvas menu (add
  a card here, fit everything). Zoom buttons are ours, not React Flow's
  `<Controls>`, because those show native tooltips.

**Add a new card type** (e.g. scene notes): add a node type in
`buildGraph.ts`, a card component in `cards.tsx`, register it in `nodeTypes`
in `WorkspaceCanvas.tsx`, and give it a minimap class.

## Editor

- [ChapterEditor.tsx](../../src/features/editor/ChapterEditor.tsx) is a
  TipTap editor with StarterKit, Typography (smart quotes, dashes, ellipses)
  and Spellcheck (see [spellcheck.md](spellcheck.md)).
- It's mounted with `key={chapter.id}`, so each chapter gets a fresh editor
  and its own undo history.
- On every change it writes the JSON document and the word count to the
  project store. On selection change it publishes the selected text to
  `workspaceStore.selection`, which the AI actions read.
- `editorBridge` exposes the live editor to other features (e.g. "Insert").
- The right-click menu is the shared text-edit menu plus contributions for
  the `editor` slot: spelling fixes on top, Lunaris actions below.

**Add an editor extension**: add it to `extensions` in ChapterEditor. Saved
documents keep any new node or mark types automatically, because content is stored as JSON.

## Binder, quick-jump and hotkeys

- The binder lists chapters in order; drag to reorder. Right-click to rename,
  set status, move or delete.
- Quick-jump (Ctrl+K) fuzzy-searches chapters and codex entries
  (`lib/text/fuzzy.ts`). Chapters open in the writing view; entries focus
  their card on the canvas and open the inspector.
- `useGlobalHotkeys` owns all app-wide shortcuts. Add new ones there, and
  pass app-level actions in through `HotkeyCommands`.

## Codex inspector

[CodexInspector.tsx](../../src/features/codex/CodexInspector.tsx) edits
the selected entry: kind, name, aliases (used for mention detection by
Lunaris), summary, custom fields, and "always give Lunaris this entry" (`pinned`).
