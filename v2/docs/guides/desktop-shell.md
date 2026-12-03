# Desktop shell (Tauri)

Code: [`src-tauri/`](../../src-tauri/), [`src/lib/platform/`](../../src/lib/platform/).

## What Rust does

Very little, on purpose. [lib.rs](../../src-tauri/src/lib.rs) registers
official plugins, three custom commands for secrets, and one that reads memory and graphics cards. Everything else is TypeScript:

| Plugin | Used for | JS wrapper |
|---|---|---|
| `fs` | Reading and writing project folders and exports; reading a picked file | `features/project/repository.ts`, `lib/platform/saveFile.ts`, `lib/platform/pickFile.ts` |
| `dialog` | OS folder picker, export save dialog, file picker (EPUB cover) | `repository.ts`, `saveFile.ts`, `pickFile.ts` |
| `http` | Model requests without CORS limits | `lib/platform/http.ts` |
| `clipboard-manager` | Paste from our right-click menu without WebView2's permission prompt | `lib/platform/clipboard.ts` |
| `opener` | Research links in the system browser; its capability allows only `http://` and `https://` URLs | `lib/platform/openUrl.ts` |
| `log` | Debug builds only | — |

| Custom command | Used for | JS wrapper |
|---|---|---|
| `secret_get` / `secret_set` / `secret_delete` ([secrets.rs](../../src-tauri/src/secrets.rs)) | API keys in the OS credential store, via the `keyring` crate (service `app.inkwell.desktop`) | `lib/platform/secrets.ts` |
| `system_info` ([system.rs](../../src-tauri/src/system.rs)) | Total memory and graphics cards with their own memory (Windows: `GlobalMemoryStatusEx` and DXGI, via the `windows` crate; elsewhere unknown), for suggesting local models. Never sent anywhere | `lib/platform/systemInfo.ts` (falls back to the browser's figures) |

App-defined commands are allowed for the app's own windows without capability entries.

Window control (minimize, maximize, close, drag) is in Tauri core, wrapped by
`lib/platform/window.ts`.

## Permissions

Tauri denies everything not listed in
[capabilities/default.json](../../src-tauri/capabilities/default.json).
When a plugin call fails with "not allowed", add the specific permission
(e.g. `fs:allow-remove`) there, never a blanket `*:default` you don't need.
`cargo check` validates permission names.

**File access (fs scope).** The fs permissions name *which operations* are
allowed, not *where*. Paths become reachable only when the user picks them in
a dialog: the dialog plugin adds the chosen file or folder to the scope for
this run. Folder pickers pass `recursive: true`, so a project folder's
`chapters/` and `snapshots/` (and a new project's folder inside the chosen
parent) are covered. Without it, writes into subfolders fail with "forbidden
path … not allowed on the scope". Nothing is granted beyond what the user
picked; a future "recent projects" list will need the persisted-scope plugin,
since grants don't survive a restart.

HTTP is limited to `http://localhost:*`, `http://127.0.0.1:*` and `https://*`.

## Frameless window

`tauri.conf.json` sets `decorations: false` and `shadow: true`. The React
`TitleBar` draws everything: the menus on the left, the emblem (the live
moon and INKWELL) centered on the window, and the window buttons.

- Elements with `data-tauri-drag-region` drag the window; double-click
  maximizes. Put it on empty areas and labels, never on buttons.
- Window buttons call `appWindow.*`. They're hidden in the browser preview.
- Tauri keeps edge-resizing for undecorated windows on Windows. If that ever
  regresses, the fallback is resize handles that call `startResizeDragging`.

## Clipboard

WebView2 asks for permission the first time a page reads the clipboard, which
shows a native bar. `readClipboardText()` avoids that by reading through
the plugin from Rust. Ctrl+C/X/V keyboard shortcuts never needed permission.

## Version pins

`tauri` is pinned to `~2.12` (Rust) with `@tauri-apps/api` and `cli` at
`~2.12` to match. Tauri 2.13 moved to gtk 0.19, but the dialog plugin (via
`rfd`) still uses gtk 0.18, and Cargo refuses two versions of `gtk-sys`
in one build. Revisit when the dialog plugin updates; bump the Rust and JS sides together.

## Running

```powershell
npm run tauri dev     # desktop app with hot reload
npm run tauri build   # NSIS installer
```
