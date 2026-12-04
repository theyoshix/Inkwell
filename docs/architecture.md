# Architecture

Inkwell v2 is a single-window desktop app: a thin **Tauri 2** (Rust) shell
around a **React 19 + TypeScript** app. Almost all logic is TypeScript; Rust
only registers official plugins (files, dialogs, HTTP, clipboard).

```
┌──────────────────────── frameless window ──────────────────────────┐
│ TitleBar  File Edit View Story Help │  ◐ INKWELL  │       — ▢ ✕    │
├────┬──────────┬────────────────────────────────────┬───────────────┤
│Rail│ Binder   │ Workspace                          │ Lunaris panel │
│ ▣  │ or Find  │  canvas view: WorkspaceCanvas      │ (AiPanel), or │
│ ≡  │ (Search- │    + CodexInspector                │ LunarisPeek   │
│ ⌇  │  Panel)  │  outline / timeline views          │ at the right  │
│ ✎  │          │  write view:  WriteView            │ edge while    │
│ ⚙  │          │    + ChapterEditor (TipTap)        │ she's hidden  │
└────┴──────────┴────────────────────────────────────┴───────────────┘
 Overlays mounted once: NewProjectDialog, SettingsDialog, the feature
 dialogs, UiLayers (menus, ask dialogs, tooltips)
```

## Folders

| Folder | What lives there | May import from |
|---|---|---|
| `src/domain/` | The data model (`Project`, `Chapter`, `CodexEntry`…). No logic beyond `newId`. | nothing |
| `src/lib/` | Framework-free helpers: text utilities, platform detection, window, clipboard, HTTP. | `domain` |
| `src/ui/` | Themed primitives and skins. Knows nothing about novels. | `lib` |
| `src/features/<name>/` | One user-facing capability each: its components, store, CSS. | `domain`, `lib`, `ui`, other features' **stores and public helpers** |
| `src/app/` | The shell: layout, title bar and its menus (`menuBar.ts`), the rail, Settings, wiring features together. | everything |
| `src-tauri/` | Native shell and permissions. | — |

Features don't import each other's components. When one feature needs to put
something into another's UI, it uses a store or a menu contribution slot (see
below).

## State: four small stores

All state lives in [Zustand](https://zustand.docs.pmnd.rs/) stores. Components
subscribe with selectors; non-React code calls `useX.getState()`.

| Store | Holds | Saved? |
|---|---|---|
| `useProjectStore` ([projectStore.ts](../src/features/project/projectStore.ts)) | The open `Project`, its folder, save state. Every edit goes through it. | Yes: autosave to disk 1.5 s after the last change |
| `useWorkspaceStore` ([workspaceStore.ts](../src/features/project/workspaceStore.ts)) | What the writer is looking at: view, open chapter, inspector, selection, overlays. | No |
| `useAiStore` ([aiStore.ts](../src/features/ai/aiStore.ts)) | Model settings and the Lunaris conversation. | Settings only (localStorage, no API key) |
| `useAvatarStore` ([avatarStore.ts](../src/features/lunaris/avatarStore.ts)) | Lunaris's current mood. | No |

Feature-local stores: `useSpellStore` (spellcheck settings and dictionaries),
`useSnapshotStore` (chapter versions, saved to `snapshots/`) and
`useFindBarStore` (find bar), `useSearchStore` (project search panel) and
`useStatsStore` (session words, stats dialog; it also logs words written per day into the project). Plus UI-only stores inside `src/ui/`: open menu, pending ask dialog, the theme
store, and `usePrefsStore` (appearance preferences: skin, background effects,
Lunaris reactions, fonts; the future Settings window edits it).

## Main data flows

**Typing.** `ChapterEditor` (TipTap) → `onUpdate` →
`projectStore.updateChapter(content, wordCount)` → binder, canvas cards and
the title bar re-render from the store → autosave fires 1.5 s later →
`projectRepository.save` writes `chapters/<id>.json` and the metadata files.

**Asking Lunaris.** Button or right-click action → `aiStore.send(prompt)` →
`buildContext` picks pinned and mentioned codex entries within a token budget
→ system prompt = persona + project + context → `createProvider(config)`
streams the reply → each chunk updates the conversation → mood goes
thinking → talking → happy (or concerned on error) → idle. "Insert" calls
`editorBridge.insertProse`.

**Opening a project.** `appCommands.openProject` → `projectRepository.pickAndOpen`
(folder dialog, read files) → `projectStore` replaces the project →
`workspaceStore` notices the new project id and resets the view → the canvas
refits.

## Cross-feature mechanisms

- **`editorBridge`**: the mounted TipTap editor, so the AI panel can insert
  text without knowing about the editor component.
- **Menu contributions**: `contributeToMenu('editor', fn)` lets the AI feature
  add Lunaris actions to the manuscript's right-click menu; the editor calls
  `collectMenuContributions('editor', ctx)` when building it. Spellcheck adds
  suggestions to the top the same way. Slots in use: `editor`
  (context type `EditorMenuContext` in `features/editor/editorMenu.ts`).
- **Hotkey commands**: `useGlobalHotkeys(commands)` receives app-level
  commands from the shell, so the navigation feature doesn't depend on it.
  Which keys run which command comes from the keymap (`ui/keys`), so the
  writer can rebind them.
- **Settings** ([app/settings](../src/app/settings/SettingsDialog.tsx)) is in
  the shell because it gathers ui panels (`FontsPanel`, `SkyLocationPanel`)
  and feature options (spellcheck). `useSettingsStore` (ui) opens it at a
  section, so features and hotkeys can open it without importing the shell.

## Platform split

Code that differs between the desktop app and the browser preview sits
behind one interface each, chosen by `isTauri`:

| Concern | Desktop (Tauri) | Browser preview |
|---|---|---|
| Projects ([repository.ts](../src/features/project/repository.ts)) | Real folders via fs + dialog plugins | One project in localStorage |
| HTTP to models ([http.ts](../src/lib/platform/http.ts)) | Tauri HTTP plugin (no CORS) | `fetch` (server must allow CORS) |
| Clipboard ([clipboard.ts](../src/lib/platform/clipboard.ts)) | clipboard-manager plugin (no prompt) | `navigator.clipboard` |
| Window ([window.ts](../src/lib/platform/window.ts)) | Minimize / maximize / close | Buttons hidden |
| Secrets ([secrets.ts](../src/lib/platform/secrets.ts)) | OS keychain via Rust commands | Memory only |
| Saving exports ([saveFile.ts](../src/lib/platform/saveFile.ts)) | Save dialog + fs plugin | Browser download |
| Picking a file ([pickFile.ts](../src/lib/platform/pickFile.ts)) | Open dialog + fs `readFile` | File input |

## Design rules

1. The canvas shows previews only; all typing happens in the full-size
   WriteView. Typing on a zoomed canvas breaks the caret, selection and IME input.
2. No native chrome: tooltips, menus, selects and dialogs come from `@/ui`.
   See [ui-and-theming.md](guides/ui-and-theming.md).
3. Colors, shadows and fonts come only from theme tokens.
4. The AI layer sets Lunaris's mood and never renders her; renderers only
   read it. This keeps Live2D a drop-in.
5. Projects are saved as JSON, one file per chapter, so saves stay small and
   diffs stay readable.
