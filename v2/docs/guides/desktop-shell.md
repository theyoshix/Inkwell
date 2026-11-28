# Desktop shell (Tauri)

Code: [`src-tauri/`](../../src-tauri/), [`src/lib/platform/`](../../src/lib/platform/).

## What Rust does

Very little, on purpose. [lib.rs](../../src-tauri/src/lib.rs) registers
official plugins, and everything else is TypeScript:

| Plugin | Used for | JS wrapper |
|---|---|---|
| `fs` | Reading and writing project folders | `features/project/repository.ts` |
| `dialog` | OS folder picker | `repository.ts` |
| `http` | Model requests without CORS limits | `lib/platform/http.ts` |
| `clipboard-manager` | Paste from our right-click menu without WebView2's permission prompt | `lib/platform/clipboard.ts` |
| `log` | Debug builds only | — |

Window control (minimize, maximize, close, drag) is in Tauri core, wrapped by
`lib/platform/window.ts`.

## Permissions

Tauri denies everything not listed in
[capabilities/default.json](../../src-tauri/capabilities/default.json).
When a plugin call fails with "not allowed", add the specific permission
(e.g. `fs:allow-remove`) there, never a blanket `*:default` you don't need.
`cargo check` validates permission names.

HTTP is limited to `http://localhost:*`, `http://127.0.0.1:*` and `https://*`.

## Frameless window

`tauri.conf.json` sets `decorations: false` and `shadow: true`. The React
`TitleBar` draws everything:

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
