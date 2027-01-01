# Desktop shell (Tauri)

Code: [`src-tauri/`](../../src-tauri/), [`src/lib/platform/`](../../src/lib/platform/).

## What Rust does

Very little, on purpose. [lib.rs](../../src-tauri/src/lib.rs) registers
official plugins and a few custom commands: secrets, keyed requests, the system check, Inkwell's own file browser and its list of granted folders. Everything else is TypeScript:

| Plugin | Used for | JS wrapper |
|---|---|---|
| `fs` | Reading and writing project folders and exports; listing folders and reading files for the file browser | `features/project/repository.ts`, `lib/platform/saveFile.ts`, `lib/platform/fileSystem.ts` |
| `dialog` | The file browser's fallback ("Use the system dialog…"), the crash screen's save | `lib/platform/systemDialogs.ts`, `lib/platform/pickFile.ts` |
| `http` | Model requests without CORS limits | `lib/platform/http.ts` |
| `clipboard-manager` | Paste from our right-click menu without WebView2's permission prompt | `lib/platform/clipboard.ts` |
| `opener` | Research links in the system browser; its capability allows only `http://` and `https://` URLs | `lib/platform/openUrl.ts` |
| `updater` | Checking GitHub Releases for a newer, signed version, and installing it when the writer says so | `lib/platform/updater.ts` |
| `process` | Restarting after an update | `lib/platform/updater.ts` |
| `persisted-scope` | Keeps folders the writer picked reachable after a restart, so the recent list can reopen them | — (works on its own) |
| `log` | Debug builds only | — |

| Custom command | Used for | JS wrapper |
|---|---|---|
| `secret_get` / `secret_set` / `secret_delete` / `secret_exists` ([secrets.rs](../../src-tauri/src/secrets.rs)) | Secrets in the OS credential store, via the `keyring` crate (service `app.inkwell.desktop`). `secret_get` refuses `api-key:*`: the page may only ask whether a key exists | `lib/platform/secrets.ts` |
| `keyed_fetch` / `keyed_fetch_stop` ([keyed.rs](../../src-tauri/src/keyed.rs)) | Requests that carry an API key: the page sends the placeholder `{{inkwell-api-key}}`, Rust fills in the key saved for the request's own host (`https`, or localhost) and streams the reply back over a `Channel` | `lib/platform/http.ts` (`appFetch` routes there) |
| `list_grants` / `forget_grants` ([grants.rs](../../src-tauri/src/grants.rs)) | Settings → Writing's list of places Inkwell may open, and forgetting them | `lib/platform/fileSystem.ts` |
| `list_folder` / `list_drives` / `peek_project_file` / `allow_path` / `make_folder` ([folders.rs](../../src-tauri/src/folders.rs)) | The file browser, on every drive: folder listings (names only), the drives, a project's own description files for its mark; allowing what the writer chose (a folder and everything in it, or one file), as the OS dialog does; making a folder. No grant takes in a whole drive, the home folder, system folders or Inkwell's settings | `lib/platform/fileSystem.ts` |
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
allowed, not *where*. Paths become reachable only when the user picks them:
in Inkwell's file browser, which then calls `allow_path` (folders recursively),
or in the system dialog, whose plugin adds the pick to the scope itself.
Folders are allowed with everything inside (`recursive: true` for the dialog), so a project folder's
`chapters/` and `snapshots/` (and a new project's folder inside the chosen
parent) are covered. Without it, writes into subfolders fail with "forbidden
path … not allowed on the scope". Nothing is granted beyond what the user
picked, plus one folder: `fs:scope` allows `$DOCUMENT/Inkwell` and everything
in it, where new projects go by default and which the welcome screen lists.

Grants from a picker last one run by themselves; the **persisted-scope**
plugin (registered right after `fs` in `lib.rs`) saves them, so the welcome
screen's recent projects open after a restart without a picker. It's pinned
to `~2.4`: 2.5 needs Rust 1.94.

**Forgetting a place.** Tauri can add to the scope but not take away, so
`forget_grants` forbids the place at once (forbidden beats allowed) and adds it
to `forget-folders.json` in the app data folder. At the next start the
`forget-folders` plugin, registered just before persisted-scope, removes both
the grant and that forbid from `.persisted-scope`, so the place is simply
unknown again. Until then `allow_path` refuses it with a "restart" message.

HTTP is limited to `http://localhost:*`, `http://127.0.0.1:*` and `https://*`.
The page itself can't reach the internet: the CSP's `connect-src` has no
`https:`, so remote requests go through the http plugin or `keyed_fetch`.

## Frameless window

`tauri.conf.json` sets `decorations: false` and `shadow: true`. The React
`TitleBar` draws everything: the menus on the left, the emblem (the live
moon and INKWELL) centered on the window, and the window buttons.

- Elements with `data-tauri-drag-region` drag the window; double-click
  maximizes. Put it on empty areas and labels, never on buttons.
- Window buttons call `appWindow.*`. They're hidden in the browser preview.
- Tauri keeps edge-resizing for undecorated windows on Windows. If that ever
  regresses, the fallback is resize handles that call `startResizeDragging`.

**Where it was left.** The window reopens with its last size, place and
maximized state, kept by [window.rs](../../src-tauri/src/window.rs) in
`window.json` in the app config folder. (Tauri's window-state plugin forgets
where a maximized window goes back to once it has been minimized.)

- The window starts hidden (`visible: false`) and is shown once it's in place,
  so it doesn't jump there from the default size.
- If the screens have changed, a window whose title bar is out of reach is
  brought back, and one from a bigger screen is shrunk to fit (`fit`).
- It's saved whenever you switch to another program too, since installing an
  update or a crash ends Inkwell without warning.
- Only its place while neither maximized nor minimized is noted, so
  un-maximizing after a restart goes back there.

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

## Installers and updates

**The installer** is NSIS only (`bundle.targets`), per user
(`installMode: currentUser`: no admin prompt, installs under
`%LOCALAPPDATA%`), with WebView2 fetched by its bootstrapper if it's missing.
The app's version is `package.json`'s (`"version": "../package.json"` in
tauri.conf.json), so there's one number to bump.

**Code signing** is off for now: installers are unsigned, so SmartScreen warns
on the first runs ("Windows protected your PC" → More info → Run anyway)
until the download builds a reputation. The release workflow signs as soon as
two secrets exist, `WINDOWS_CERTIFICATE` (the .pfx, base64) and
`WINDOWS_CERTIFICATE_PASSWORD`: it imports the certificate and passes its
thumbprint to the build. For Azure Trusted Signing instead, set
`bundle.windows.signCommand` to its signing tool.

**Updates** ([features/updates](../../src/features/updates/updateStore.ts)):

- **Where**: the updater plugin reads
  `https://github.com/theyoshix/Inkwell/releases/latest/download/latest.json`,
  which the release workflow uploads. `latest` is the newest *published, full*
  release: drafts and pre-releases are never offered.
- **Trust**: every update carries a signature made with the updater's private
  key; the app holds the public key (`plugins.updater.pubkey`) and refuses
  anything else. The private key lives only with the maintainer and in the
  repository's Actions secrets (`TAURI_SIGNING_PRIVATE_KEY` and `…_PASSWORD`),
  never in the repository. Losing it means existing installs can't update
  (they'd need a manual install of a build with a new public key).
- **When**: a quiet check right at startup (`scheduleLaunchCheck`, after the
  first paint; it never holds up opening a project), so an offer comes before
  the writer is into their work rather than interrupting it, if
  Settings → Updates allows it (`checkForUpdates`, on by default), and on
  request: Help → Check for updates…, or Settings → Updates → Check now. The
  quiet check says nothing unless there's an update; asking always answers
  (up to date, or why the check failed). The browser preview says updates
  come with the desktop app.
- **Offer, never push**: a newer version shows a note at the bottom left,
  where the companion brings it up in their own voice (plain words for a
  companion without a character; the lines are in `updateTalk.ts`), with the
  notes' first three bullet points (`highlights`). What's new opens the full
  notes (the release body in `latest.json`; simple Markdown, drawn by
  `notesBlocks`), with Lunaris's chibi holding up the new version; Later (no
  note for that version again this session); Install and restart. Nothing
  downloads before that click. On the welcome screen she offers it in her
  bubble instead. The note slides in; with reduced motion it just appears.
- **Installing**: the open project is saved first; if saving fails the update
  waits and says why. Then it downloads (progress in the note, in their
  voice: a bar with a soft light running along it, or a sliding segment while
  the size is unknown; still under reduced motion), the NSIS
  installer runs in passive mode (a progress window, no questions) and closes
  Inkwell, and Inkwell opens again. If anything fails the offer stays.
- **Trying it in the preview**: `setUpdateSource(async () => fakeUpdate)`
  from updateStore.ts (in the console, by importing the module) shows the
  note and dialog without a server.

**Making a release**:

1. Bump `version` in `package.json` (and `src-tauri/Cargo.toml` to match;
   `npm install --package-lock-only` and `cargo check` update the locks).
2. Write what's new in `docs/releases/v<version>.md`
   ([the last one](../releases/v2.0.0-alpha.10.md)): a few bullets, the three
   that matter most first, since the update card shows the first three.
3. Commit, tag `v<version>` and push the tag. That runs **Release Inkwell 2**
   ([release.yml](../../.github/workflows/release.yml)); running it from the
   Actions tab does the same, and its optional **notes** box takes the file's
   place. Without notes it stops rather than ship placeholder text. It tests
   and builds Windows (NSIS installer) then Linux (AppImage and .deb) with
   [tauri.release.conf.json](../../src-tauri/tauri.release.conf.json)
   (which turns on the update files, so local builds don't need the key), and
   drafts one release with the installers, their `.sig` files and a
   `latest.json` covering both.
4. Check the draft and publish it as a full release. Installed copies see it
   at their next start. The app's What's new comes from `latest.json`, written
   at build time from the notes: editing the release's text afterwards
   doesn't change it (to fix notes, edit and re-upload `latest.json`; the
   signatures cover the installers, not the notes).

**Trying a build** without a release: run the workflow by hand with **Build
only**; the installers are kept as the run's artifacts.

**Linux**: an AppImage (updates itself like the Windows build) and a .deb
(updated by reinstalling). Built on Ubuntu 22.04 against WebKitGTK 4.1;
API keys go to the Secret Service (GNOME Keyring, KWallet), so a desktop
without one can't keep keys. **macOS** isn't built: it would need a Mac to
test on, and Apple's signing to open without warnings.

**One-time setup** of the updater key (the maintainer, not in the repo; done
2026-12-03, key in `~/.tauri`):

```powershell
npx tauri signer generate -w "$HOME\.tauri\inkwell-updater.key"
```

Run it from the repository folder (the Tauri CLI is installed there). It asks
for a password.
Put the public key (`inkwell-updater.key.pub`'s contents) in
`plugins.updater.pubkey`, and the private key file's contents and the
password in the repository's Actions secrets. Keep a backup of both.

## Version pins

`tauri` is pinned to `~2.12` (Rust) with `@tauri-apps/api` and `cli` at
`~2.12` to match. Tauri 2.13 moved to gtk 0.19, but the dialog plugin (via
`rfd`) still uses gtk 0.18, and Cargo refuses two versions of `gtk-sys`
in one build. Revisit when the dialog plugin updates; bump the Rust and JS sides together.

## Running

```powershell
npm run tauri dev     # desktop app with hot reload
npm run tauri build   # NSIS installer (no update files; the release workflow makes those)
```
