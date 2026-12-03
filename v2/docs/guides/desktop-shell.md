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
| `persisted-scope` | Keeps folders the writer picked reachable after a restart, so the recent list can reopen them | — (works on its own) |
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
picked, plus one folder: `fs:scope` allows `$DOCUMENT/Inkwell` and everything
in it, where new projects go by default and which the welcome screen lists.

Grants from a picker last one run by themselves; the **persisted-scope**
plugin (registered right after `fs` in `lib.rs`) saves them, so the welcome
screen's recent projects open after a restart without a picker. It's pinned
to `~2.4`: 2.5 needs Rust 1.94.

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

## Crash reports

When something goes wrong, Inkwell keeps a short report on this computer
and never sends it: the writer saves one as a text file and sends it
themselves (Help → **Crash reports…**). Keeping them is on by default; the
switch is in that dialog (preference `crashReports`).

- **Catching**: `CrashBoundary`
  ([CrashBoundary.tsx](../../src/features/crashReports/CrashBoundary.tsx))
  wraps the whole window (`scope="app"`, in `main.tsx`) and each part
  (`scope="part"`, in `App.tsx`): the side panel, the view in the workspace
  and the companion. A part that fails shows "Something went wrong in the
  canvas" with **Try again** in its place, and comes back by itself when
  its `resetKey` changes (another view, panel or companion state); the rest
  of the app keeps working. If the whole window fails, the project is saved
  first (the store still holds it; only drawing it failed), then a plain
  screen offers **Reload Inkwell** and the report. Errors outside drawing
  (event handlers, timers, failed promises) are caught by
  `installCrashHandlers` (window `error` and `unhandledrejection`).
- **What a report holds**
  ([crashReports.ts](../../src/lib/diagnostics/crashReports.ts)): the
  error's name, message (cut to 400 characters) and stack frames, React's
  component stack for drawing errors, where it happened, when and how often,
  and context: Inkwell's version (`__APP_VERSION__`, from package.json via
  Vite's `define`), desktop or browser, the user agent, the skin (a writer's
  own skin by its base, not its name) and the view. Inkwell adds nothing from
  the project. `redact` replaces user names in paths, and removes things
  that look like keys or tokens and email addresses.
- **Keeping**: localStorage `inkwell:crashes`, the newest 10. A repeat of
  the same error (same kind, area, name, message and top stack frame) is
  counted instead of kept twice. The browser's harmless noise
  (`ResizeObserver loop…`, `Script error.`, aborted requests) is skipped.
  Recording never throws.
- **The dialog**
  ([CrashReportsDialog.tsx](../../src/features/crashReports/CrashReportsDialog.tsx)):
  the reports, newest first; the chosen one shown exactly as it will be
  saved, with an optional "What were you doing?" note; **Save as a file…**,
  **Copy**, **Delete…** and **Delete all** (both ask; they can't be undone).
  The Help menu shows how many there are.
- Rust panics aren't caught yet; the native side is thin (see above).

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
