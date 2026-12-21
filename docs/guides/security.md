# Security: what a reply or a file can't do

Inkwell reads text it didn't write: AI replies, imported manuscripts,
Scrivener projects, dictionaries, skin files. Any of it could be written to
trick the AI (a prompt injection hidden in a manuscript) or the app. The rule
is that none of it can run as code, and the AI can only change your project
when you confirm.

Notepad Omega was hit by exactly this (its 1.6.37 "Safe replies" fix): chat
replies went from Markdown into `innerHTML` with no cleaning and no Content
Security Policy, so a reply carrying `<img onerror=…>` ran script with the
app's full access, its terminal included. Inkwell's layers against that,
each guarded by [security.test.ts](../../src/security.test.ts):

1. **Text never becomes HTML.** There is no `innerHTML`,
   `dangerouslySetInnerHTML`, `eval` or `srcdoc` anywhere in `src`: replies,
   notes and previews are React text, which the page shows as characters.
   Text that goes into the manuscript goes in as text nodes
   (`editorBridge.insertProse`), never as an HTML string. Files are parsed as
   data (`DOMParser` on XML, which never runs anything; ProseMirror's schema for
   chapters).
2. **The shipped page runs only its own scripts.** The CSP in
   [tauri.conf.json](../../src-tauri/tauri.conf.json) allows scripts from the
   app itself only (`script-src 'self'`, plus `'wasm-unsafe-eval'` for
   WebAssembly, no inline script, no `eval`), and pictures only from the app,
   `data:`, `blob:` and `asset:`, so displaying something can't call a
   stranger's server. Even if HTML slipped in, it couldn't run.
3. **The AI acts only through confirmed cards.** Its actions
   ([chatActions.ts](../../src/features/ai/chatActions.ts)) touch the open
   project only (codex entries, links, notes, ideas, opening a chapter,
   proofreading), each shown as a card you confirm, undoable. It has no file,
   network or system actions, and opens no links itself.
4. **The native side can't run programs.** No shell plugin; the opener opens
   only `http(s)` addresses in your browser, never files or paths. The app's
   own commands store secrets, read system info, and serve the file browser.
5. **The file browser's grants hold the line by themselves.** `allow_path`
   and `make_folder` ([folders.rs](../../src-tauri/src/folders.rs)) can be
   called without a click, so they refuse what would matter if something ever
   did run in the page: whole drives, the home folder, system folders, all of
   AppData (app settings, and the Startup folder, where a file runs at sign-in),
   macOS's `~/Library`, hidden files and folders (where Linux keeps
   `~/.bashrc` and `~/.config/autostart`), and program or script files
   (`.exe`, `.bat`, `.ps1`, `.lnk`, `.sh`, `.desktop`, …). (If macOS builds
   come, `~/Library` holds iCloud Drive: allow that one place then.) Browsing
   itself reads only names and projects' own description files.

6. **API keys never reach the page.** The keychain hands the page no
   `api-key:*` secret (`secret_get` refuses; the page only asks
   `secret_exists`). Settings keeps the placeholder `{{inkwell-api-key}}` where
   the key would be, and a request carrying it goes to `keyed_fetch`
   ([keyed.rs](../../src-tauri/src/keyed.rs)), which fills in the key saved
   for **that request's own host**, taken from its URL, never from the page.
   So a page that asked for the Anthropic key on its way to a stranger's
   server would send the placeholder, or nothing. Only `https`, `localhost`
   and `127.0.0.1` get keys.
7. **The page itself reaches nothing outside.** The CSP's `connect-src` has no
   `https:`: AI requests go through the native side (`appFetch`), so the page
   only talks to itself and local servers. `font-src` allows the app and
   `data:` (the bundled fonts are inlined).
8. **Folders can be taken back.** Settings → Writing lists every place
   Inkwell may open and forgets the ones you pick
   ([grants.rs](../../src-tauri/src/grants.rs)): forbidden at once, and gone
   from the saved list at the next start.

**What's left, knowingly.** If script did run in the page despite all of the
above, it could use the AI providers you set up (with your keys, through the
native side, but only toward their own servers), and write ordinary files in
folders you've chosen. That's why layers 1 and 2 are tested and must stay:
they are what keeps script out.

**When adding features**, keep these true: show text as React text (if HTML is
ever needed, clean it with DOMPurify and add the place to the test's sink
list deliberately); new AI actions stay inside the project and behind a card;
no shell or path-opening permissions; never loosen `script-src` or add
`https:` back to `connect-src`; never let a command return an API key.
