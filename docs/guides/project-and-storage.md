# Projects and storage

Code: [`src/domain/types.ts`](../../src/domain/types.ts),
[`src/features/project/`](../../src/features/project/).

## The model

A `Project` holds everything in memory: `chapterOrder` (manuscript order),
`chapters` and `codex` keyed by id, `relationships`, and canvas positions.
Chapter text is a TipTap JSON document (`Chapter.content`), not HTML, so it
round-trips without loss.

## On disk

```
MyNovel/
  project.json          title, author, chapterOrder, chapterMeta (everything but content), canvas,
                        dictionary, goals, writingLog
  codex.json            { [id]: CodexEntry }
  relationships.json    Relationship[]
  chapters/<id>.json    one TipTap document per chapter
  snapshots/<id>.json   saved versions of that chapter (Snapshot[]), written on change
  backups/              rolling copies of the whole project (see Backups)
  versions/<id>.json    tagged versions of the whole book (VersionTag, see Versions)
  images/<id>.webp      card images: entry faces, chapter strips
  encryption.json       only when encrypted: then every file above is sealed (see Encryption)
```

`repository.ts` splits and joins this. `formatVersion: 2` is stored so a
future format change can migrate old projects. Optional project-level fields
(like `parts`, `dictionary`, `goals`, `writingLog`) are saved in `project.json` automatically.

## Editing and saving

- Every change goes through a `projectStore` action, which calls the internal
  `mutate`. That sets `saveState` to `dirty` and restarts a 1.5 s autosave
  timer (`AUTOSAVE_MS`), which never waits more than 10 s after the first
  unsaved change (`AUTOSAVE_MAX_MS`), so steady typing is saved too. Never
  `setState({ project })` from outside the store.
- `saveNow` writes everything. Writing only changed chapters is a later
  optimization; `save` already writes one file per chapter, so this is easy to add.
  A change made while a save is writing leaves the project `dirty` (that save
  didn't include it).
- **Crash safety.** Saves never overlap (`saveNow` queues behind the one
  writing). Closing waits for unsaved changes and any save still writing
  ([saveOnClose.ts](../../src/app/saveOnClose.ts): the title-bar X, Exit,
  Alt+F4 and the taskbar all go through the window's close request), and asks
  before closing if saving fails or takes over `CLOSE_WAIT_MS` (8 s); after a
  crash, with no way to ask (`canAsk`), it closes rather than stay stuck. Leaving the window (switching apps) saves
  too (`saveIfDirty`). Every project file is written all-or-nothing
  (`atomicWrites`): to `name.saving` beside it, then renamed over it, so a
  crash or power cut mid-save leaves the old version or the new one, never
  half a file; when the rename can't happen (another program holding the
  file) it writes in place. A `.saving` file a crash leaves behind is never
  read as the project's (`projectFilesIn` skips it). At most the last 1.5 s of typing (10 s while
  typing nonstop) can be lost to a crash, plus the backups every so often.
- A project with `location === null` (the starter sample, or a new project
  in the browser) isn't written anywhere until "Save as…".

## Creating and opening

- **New project** ([NewProjectDialog.tsx](../../src/features/project/NewProjectDialog.tsx)):
  the parent folder starts as `Documents/Inkwell` (created when first needed,
  `ProjectRepository.defaultProjectsFolder()`); "Choose another folder…"
  picks a different one. The project goes in `<parent>/<safe title>/`.
  Creation refuses a folder that already holds `project.json`.
- **Opening without a picker**: `openFolder(dir)` on the repository and the
  project store opens a known folder (a project or a series' top folder),
  unlocking it if it's encrypted; `pickAndOpen()` is the picker plus the same.
- <a id="choosing-folders"></a>**Choosing folders**: `pickAndOpen()` and
  `pickFolder(title)` use Inkwell's own browser
  ([browseProjects.ts](../../src/features/project/browseProjects.ts)), starting
  in Documents/Inkwell (**Inkwell projects** in its places). Project and series
  folders wear a book and their title and counts ("The Ember Lantern · 3
  chapters · 67 words", "Encrypted project"), read with `describeFolderWith`
  through `browsingFs`, which reads only a project's own description files
  (`peek_project_file`), so nothing needs allowing first. Open accepts
  only those (double-click one, or pick it and Open); New project and Save as…
  take any folder, with New folder at hand.
  **Settings → Writing → Folders Inkwell can open** lists every place chosen
  so far ([FoldersPanel.tsx](../../src/app/settings/FoldersPanel.tsx)) and
  forgets the ones you pick (not the open project's); see
  [desktop-shell.md](desktop-shell.md#permissions).
  Both stores' open actions save the open project first if it has changes
  not yet autosaved, so reopening the same project reads them back.
- **Reading a folder without opening it**: `describeFolder(dir)` returns a
  `FolderSummary` (project or series, title, words, chapters, books) or null
  if it holds no project. Encrypted folders give no title or counts (they're
  sealed); a book inside a series gives null, since it opens from its series.
  `listProjectsIn(dir)` does this for each folder inside one.
- **Templates** ([templates.ts](../../src/features/project/templates.ts)):
  `blank` and `sample`. Add one by extending `TemplateId`, `TEMPLATES` and
  `createProjectFromTemplate`.
- **The sample story** ([sampleProject.ts](../../src/features/project/sampleProject.ts),
  its text in [sampleProse.ts](../../src/features/project/sampleProse.ts)):
  *The Ember Lantern*, a short book in progress. Seven chapters written and one
  planned, in three parts, with scenes, a flashback, two points of view, plot
  threads, ideas, a hand-laid canvas, and a link and a detail that change, so every
  view has something in it. It makes nothing up about the writer (no words per
  day). It's called **the sample story** everywhere. Tests that need a small
  book use [smallStory.ts](../../src/testing/smallStory.ts) instead, so the
  sample can change freely.
- **Its hidden mistakes** ([features/sampleHunt/](../../src/features/sampleHunt/)):
  ten, on purpose, so a new writer can see what their model catches. Five in
  the story (an age, a look, an object, a room, a forgotten letter) for "Read
  the whole book", and five typos in chapter 7 for "Proofread chapter 7". The
  first run, the sample's empty chat and Help all say so. "What mistakes are
  hidden here?" shows the answers, with those found or fixed, and a read of the
  whole book ends with how many of the five it caught. `PLANTED` lists them; a
  test keeps it and the text together, so don't correct the sample's typos.
- **Save as…** ([appCommands.ts](../../src/app/appCommands.ts)) asks before
  overwriting an existing project.
- Any change of `project.id` resets the workspace (open chapter, inspector,
  selection) through a subscription in `workspaceStore.ts`. Deleting the open
  chapter or the inspected entry also clears those references.

## Welcome screen and project library

[features/library/](../../src/features/library/) shows at every launch and
from File → Project library…; anything opened, created or imported makes it
step aside (`startRecentTracking`, called once in `main.tsx`).

- **Recent list** ([recentProjects.ts](../../src/features/library/recentProjects.ts)):
  localStorage `inkwell:recent`, newest first, at most 12. Each entry keeps
  the folder (a series by its top folder), title, words, chapters, when it
  was opened, and where the writer left off: the view, the open chapter and
  its title, and the writing streak as of a day (for the greeting). Folders compare as the system does (`sameFolder`: slashes, a trailing
  slash, and case on Windows paths). An **encrypted** project keeps its folder
  only: `rememberProject`, `updateRecent` and `readRecents` all strip the
  title, counts, chapter title and streak, so nothing sealed on disk leaks to
  this list.
- **Tracking** ([libraryStore.ts](../../src/features/library/libraryStore.ts)):
  a change of location or project id puts the project on top; each save
  updates its title and counts in place; each change of view or chapter
  records where the writer is.
- **Reopening** (`openFromLibrary`): opens the folder, then restores the
  chapter if it still exists and the view (the writing view only with a
  chapter; otherwise the canvas).
- **Refreshing** (`refreshLibrary`, when the screen shows): each recent folder
  is read again; gone ones are marked "Not found" and can be removed from the
  list (the × never touches the folder). Projects in `Documents/Inkwell` not
  already listed show under "In Inkwell" (desktop only).
- The browser preview has one storage slot, so its list holds at most the one
  project, under the location `localStorage`.

**The page** (`WelcomeScreen.tsx`) is hosted by the companion when they wear
Lunaris's look (any other companion gets the same page without a figure, and
plain wording for Minimal):

- **Her figure** (`WelcomeHost.tsx`): with the Live Lunaris test on, her Vis
  Anima model full body (`LiveStage` with `variant="welcome"`; see
  guides/lunaris-and-ai.md); otherwise, or when it can't draw, Inkwell's title
  art ([TitleArt.tsx](../../src/features/lunaris/TitleArt.tsx)): her on her bed,
  writing, in the wider half of the window (cropped around her when that's
  narrow, left out under 820px). Her socks are on or off by
  chance each time, and a click changes it. The same art is
  in Help → About Inkwell. Live, she greets in the greeting's mood once (a wave where
  her rig can), then rests with a light smile (`happy:0.4`); hovering a
  project or button makes her look at it (`lookAt`), Import makes her curious.
- **Her line** (`WelcomeBubble.tsx`: her words on the page, not in a box; lines from
  [greeting.ts](../../src/features/library/greeting.ts)): written locally from
  the time of day and the last project (where it was left, a streak still
  standing, two weeks away, a folder gone, a locked project), the same line
  all day. Opening Inkwell never calls a model. A new version on offer
  replaces the greeting (`updateGreeting`) with What's new / Later / Install,
  and the corner update notice stays hidden while the welcome screen shows.
- **The page**: the script wordmark (`assets/brand/wordmark.png`, a CSS mask
  in the skin's text color), the last project as a big Continue card (counts,
  chapter, when, a streak chip; the folder on hover), the other recent projects and those in
  Documents/Inkwell, then New / Open / Import / Sample as a quiet row.
- **First run** (`FirstRun.tsx`): with no recent projects and
  `inkwell:welcomed` unset, three steps take the projects' place: a look (the
  skin cards from Settings, applied as chosen: four in a square, Selene and
  Midnight over Solaris and Parchment, with an arrow that slides out the rest
  in a strip scrolled sideways, by wheel too; `ThemePicker.tsx`, `firstThemes.ts`), a model (Setup help, and a way
  to the model settings), and a first story (new, import, or the sample).
  Skip setup ends it at any step; Help → Welcome tour walks through it again
  (`replayFirstRun`, the `touring` flag: shown even with projects in the list,
  and over once the welcome screen steps aside).

## Series

Several books sharing one world ([domain/series.ts](../../src/domain/series.ts),
[features/series/](../../src/features/series/); the design note is
[plans/series.md](../plans/series.md)). **File → Make a series…** turns the
open book into the first of a series; in one, the same entry (**Series:
name…**) and the line under the book's name in the binder open the books.

- **What's shared** (`WORLD_FIELDS`): the codex, links between two entries,
  the book's own kinds of entry and link, the research shelf, the dictionary,
  names marked not-a-name, the house style and watched words. Each book keeps
  its chapters, canvas, notes, regions, ideas board, goals, writing log,
  snapshots and backups, and links that touch a chapter or note
  (`isWorldLink`). Pictures go where they're shown: entry faces and research
  pictures with the world, chapter strips and maps with the book.
- **In memory a book of a series is an ordinary `Project`** with `series`
  set (the series' name and its books in reading order, each with its
  chapters' ids and titles), so nothing else needs to know. The repository
  splits it for saving (`splitSeries`) and joins it when opening
  (`joinSeries`); links to an entry deleted while another book was open are
  dropped then.
- **On disk**:

  ```
  The Lantern Cycle/
    series.json          the books in order, the last one open, kinds, research,
                         dictionary, house style
    codex.json
    relationships.json   links between entries
    images/              entry faces, research pictures
    books/<book id>/     a book folder (project.json with "inSeries": true,
                         chapters/, snapshots/, backups/, versions/, its own links and pictures)
  ```

  Open a series by choosing its folder: the book open last opens. Choosing a
  book's own folder says to open the series instead, because its world is
  outside what was chosen (and so outside what Inkwell may touch).
- **Making a series** copies the book into `<parent>/<series name>/books/<id>/`
  with its snapshots (`makeSeries`); its old folder stays as it was. It
  refuses a name whose folder is already there.
- **Books** (the Series dialog): rename the series, put the books in order
  (the story's order, so facts that change follow it), open another (the open
  one is saved first, and stays open if that fails), or add one (`addBook`:
  the world, one empty chapter, opened straight away). Undo history starts
  afresh with each book.
- **Across the books**: facts that change carry on into later books (see
  "Facts that change over the story" in
  [canvas-and-writing.md](canvas-and-writing.md)); research attached to
  another book's chapter keeps its chip ("Book One, Ch 3"); deleting an entry
  says it leaves the codex every book shares. The canvas shows every entry of
  the world; "Where they appear" counts this book.
- **Browser preview**: one series in localStorage (`inkwell:dev-series` and
  `inkwell:dev-book:<id>`); Open brings back whichever was saved last, the
  series or the single project.

## Recipes

**Add a field to chapters or codex entries.** Add it to the interface in
`domain/types.ts` (optional, so old projects still load), handle it in the UI,
and you're done: the repository saves whole objects. Only fields on `Project`
itself need a change in `repository.ts`, because the project file is assembled by hand.

## Snapshots

Saved versions of a chapter ([features/snapshots/](../../src/features/snapshots/)).
Take one from the writing view's **Snapshots** button or the binder's right-click menu.

- `snapshotStore` loads a chapter's snapshots on demand and writes the whole
  list to `snapshots/<chapterId>.json` on every change. They're separate
  from the project autosave, so large histories don't slow it down.
- **Restore** always takes a "Before restoring …" snapshot first. If the
  chapter is open, the text is replaced through the editor, so Ctrl+Z also
  undoes it. Otherwise the project store is updated directly.
- A project without a folder keeps snapshots in memory and writes them when
  it gets one ("Save as…").

**Compare** shows what changed between a snapshot and the chapter now
([compare.ts](../../src/features/snapshots/compare.ts), using jsdiff):
paragraphs are matched first, then edited paragraphs are diffed word by word
(added text highlighted, removed text struck through). A paragraph that keeps
less than 40% of its text is shown as removed + added instead of an
interleaved mix. Long unchanged stretches collapse to "… N unchanged
paragraphs …" with one paragraph of context around each change.

**What changed** (Story → Revise → What changed…,
[WhatChangedDialog](../../src/features/snapshots/WhatChangedDialog.tsx))
shows, chapter by chapter, what **this sitting** changed or what the **last
sitting** did, each chapter with its added and removed words and the same
diff view as Compare (`DiffView`). A sitting begins when a project opens.

- The first time a sitting changes a chapter's text, `snapshotStore` keeps
  the chapter as it stood: an automatic snapshot labelled "Start of a
  sitting", with the sitting's id in `Snapshot.session`. It's listed with
  the others, so it can be restored too. Only the newest five per chapter are
  kept (`keepRecentSessions`); snapshots taken by hand are never pruned.
- `sittingChange` in [sessions.ts](../../src/features/snapshots/sessions.ts)
  picks what to compare. This sitting: its start snapshot against now. Last
  sitting: the newest earlier start snapshot against this sitting's start
  (or now, when this sitting hasn't touched the chapter). "Last sitting" is
  per chapter: each chapter's last sitting before this one.
- The dialog opens on this sitting once something has changed, otherwise on
  the last sitting: sitting down, it answers "where was I?".
- Chapters whose text is unchanged are left out; → opens a chapter to write.


Entries and chapters can carry a picture (`image` on `CodexEntry` and
`Chapter`: an id). While a project is open, the images themselves are data
URLs in `Project.images`, so unsaved projects (the sample) can have them too.
On disk each is `images/<id>.webp` (PNG where the WebView can't encode WebP).

- Ids come from the content (`imageIdFor`: SHA-256), so the same picture is
  stored once and an existing file is never rewritten.
- `setCardImage` sets or removes a card's picture and drops pictures no card
  uses any more; on save, files in `images/` no card uses are deleted (the
  `fs:allow-remove` capability).
- Pictures in the text have ids that start with `pic_` and keep their own format
  (JPEG or PNG). They're never deleted on save: a snapshot, or the chapter's undo,
  may still use one.
- Images are framed before they're stored ([lib/images](../../src/lib/images/images.ts),
  `cropImage` in ui/crop): a face is 512 px square, a chapter strip 1200 x 300,
  so projects stay small.


## Undo and redo

Everything outside the prose can be undone: cards, links, notes, regions,
moves and tidies, chapter details (title, synopsis, status, mood, target),
Storyline, images and goals ([history.ts](../../src/features/project/history.ts)).
Ctrl+Z, and Ctrl+Y or Ctrl+Shift+Z, work whenever no text field has focus; in
a field or the editor, that field's own undo runs. The Edit menu names the
step ("Undo delete chapter").

- Every change goes through `mutate` with a step: a label, and a key for
  changes that should merge. `false` means not undoable: the editor's prose
  and word counts (its own undo owns them), the word log and the dictionary.
- One action is one step: changes made in the same synchronous action join
  the open step (a new card's entry and its position). Typing in one field is
  one step: same-key changes within 1.5 s join (`MERGE_MS`). A new card and
  the name you give it are one step (`carryOnStep`); left unnamed, the card
  is a step by itself, and naming it later is another.
- Undo never rolls back prose: `keepLive` brings back the older project but
  keeps every chapter's current text and word count, the word log and the
  dictionary. A chapter with writing that the older project didn't have yet
  (undoing "add chapter" after writing in it) stays where it is.
- Deletes are steps of their own (no merge key), so a delete right after an
  edit isn't folded into it. A new card kept without a name ends its step
  (`settleStep`), so the next change starts a fresh one.
- Each step keeps the project from before it; updates are immutable, so steps
  share almost everything. 100 are kept, and opening or creating a project
  clears them.
- Deletes undo can reverse (chapters, entries, notes) confirm through
  `askDelete`, which asks unless the writer turned off Settings → Writing →
  "Ask before deleting" (preference `confirmDeletes`, on by default); its
  prompt adds "Ctrl+Z brings it back." Deletes undo can't reverse (snapshots,
  companions) always ask, through `askConfirm`.

## Backups

[backups.ts](../../src/features/project/backups.ts): after a successful save,
the whole project (minus picture data, which stays in images/) is copied to
`backups/<YYYY-MM-DD_HHmm-ss>.json` inside the project folder, at most every
10 minutes, plus at the first save after opening (so the state you opened is
kept). The newest 10 are kept; other files in the folder are never touched. A
failed backup never fails the save.

File → **Restore a backup…** ([RestoreDialog.tsx](../../src/features/project/RestoreDialog.tsx))
lists them newest first with what each holds (chapters, words, codex
entries). Restoring is one undo step (`restoreBackup`), and keeps today's
pictures, word log and dictionary (`fromBackup`). The browser preview keeps
backups in localStorage with the same rules.

## Versions

Version tags ([features/versions/](../../src/features/versions/)): the whole
book kept under a name ("First draft complete"), taken only when the writer
asks and kept until they delete it (backups come and go on their own).

- **Stored** as `versions/<id>.json` (a `VersionTag`: id, name, `takenAt`,
  and the project as `toBackup` makes it, so without picture data). There's
  one file per version, so renaming one rewrites only that file. The browser
  preview keeps each in localStorage (`inkwell:dev-version:<id>`). A file that
  can't be read is left out of the list, not deleted. Versions need the book
  to be saved in a folder.
- **Names** are new among the book's versions, ignoring case
  (`versionNameProblem`).
- **Comparing** (`compareVersion`, pure): chapters written since, cut since,
  and changed (text by `compareDocs`, as in What changed, or title, as
  "was “…”"), plus whether chapters were moved, and words then and now.
- File → **Versions…** ([VersionsDialog.tsx](../../src/features/versions/VersionsDialog.tsx))
  tags the book, lists versions newest first, and for the chosen one shows
  what changed since, with each changed chapter's diff. From there:
  - **Bring back** one chapter: its text and title as they were. A snapshot
    "Before bringing back “name”" is taken first, and the text goes through
    `putChapterText`, so it's also undoable in the editor.
  - **Go back to it**: the whole book, as one undo step labelled
    "restore “name”". Like restoring a backup (`fromBackup`), it keeps today's
    pictures, word log, dictionary and series list. Undo never removes chapters
    that have writing in them (see Undo and redo), so undoing it keeps any
    chapter it brought back.
  - **Rename** or **delete** a version (delete asks first; the book isn't
    touched).

When saving fails, the app says so once ("Couldn't save", app/saveErrorNotice.ts)
and points to File → Save as…; saving tries again with the next change.

## Encryption

File → **Encryption…** (opt-in, per project; for a series, the whole series)
keeps the project's files unreadable without its password: project.json,
the codex, links, chapters, pictures, snapshots, backups and versions. Code:
[`src/features/encryption/`](../../src/features/encryption/),
[`src/lib/crypto/sealing.ts`](../../src/lib/crypto/sealing.ts),
[`src/features/project/projectFiles.ts`](../../src/features/project/projectFiles.ts).

**How it's kept.** One random data key (AES-256-GCM, WebCrypto) seals every
file. `encryption.json`, in the project's folder (a series': its top
folder), holds that key wrapped twice: with a key derived from the password
(PBKDF2-SHA-256, 600,000 rounds, a random salt) and with one derived from the
**recovery key** (25 characters, 125 random bits, Crockford base32), plus a
check value. Changing the password rewraps the data key; no file is written
again. A sealed file is `INKWELL` + 0x01, a 12-byte nonce and the ciphertext;
anything else reads as a plain file. Only the repository's own files are
sealed (`projectFilesIn`): anything else the writer keeps in the folder is
left alone.

**Turning it on**: a password typed twice (8 characters at least), then the
recovery key, which the writer copies or saves as a text file and confirms
they've kept. Then the project is saved, `encryption.json` written, its key
noted in the keyring, and every file written again sealed. **Off** (with the
password): new writes go plain at once, every file is opened and written
plain, then `encryption.json` is removed. Either way a project stopped
half-way still opens, since plain files read as they are.

**Opening.** `pickAndOpen` finds `encryption.json` and calls
`requestUnlock`: a key remembered on this computer (if it still fits the
check value), or else the Unlock dialog (password, or "Forgot the password?
Use the recovery key", and "Remember on this computer"). Cancelling opens
nothing. A book folder inside an encrypted series can't be opened on its own:
the error says to open the series' folder.

**While it's open**, the keyring (`features/encryption/keyring.ts`, memory
only) maps each unlocked root folder to its key, and `sealedFs` seals and
opens files under it, so the rest of the repository is unchanged. A copy of
the open project in a new folder (Save as, Make a series, a new book of the
series) carries the encryption along: `save` writes the same
`encryption.json` there before the first file (`carriedKey`). A plain project
saved over an encrypted one removes the old `encryption.json`.

**Remembering** puts the data key (base64) in the OS keychain as
`project-key:<encryption id>`, like API keys (`lib/platform/secrets.ts`); off
by default, and one switch forgets it. In the browser preview it's kept in
memory only, and the preview's storage is sealed the same way (values start
`inkwell-sealed:`, the header is `inkwell:dev-encryption`).

**Not covered**: exports are plain files; the Markdown folder (inside the
project's folder) is plain text, and the dialog says so while it's on. Files
written before encryption was turned on may survive elsewhere: the OS's file
history, cloud sync versions, the disk itself. Without the password or the
recovery key nobody can open the project, Inkwell included.

## Markdown folder

File → **Markdown folder…** (opt-in, per project: `Project.markdownSync`)
keeps every chapter as a Markdown file too, in a `markdown/` folder inside the
project's folder, for other editors or for version control. It lives inside
the project's folder so it's always somewhere Inkwell may write, and goes into
git along with the project. In the browser preview it's a slot in
localStorage (`inkwell:dev-markdown:<location>`).

| File | What it does |
| --- | --- |
| [markdown.ts](../../src/features/markdownSync/markdown.ts) | `chapterToMarkdown` / `markdownToChapter`: a chapter as its file and back, lossless for what Markdown can hold |
| [syncPlan.ts](../../src/features/markdownSync/syncPlan.ts) | `planSync`: what to write, rename and remove, and which files were changed elsewhere (pure) |
| [syncFolder.ts](../../src/features/markdownSync/syncFolder.ts) | The folder on disk, or the browser preview's stand-in |
| [markdownSyncStore.ts](../../src/features/markdownSync/markdownSyncStore.ts) | Runs a sync after every save and when the window regains focus; bringing in and keeping Inkwell's |
| [MarkdownSyncDialog.tsx](../../src/features/markdownSync/MarkdownSyncDialog.tsx) | The dialog, and the binder's line when files were changed elsewhere |

**The files.** One per chapter, named by place and title (`03 The Glass
Marsh.md`), each with a little front matter (`inkwell:` the chapter's id,
`status:`, `synopsis:`), `# Title`, then the text: `*italic*`, `**bold**`,
`~~strike~~`, `<u>underline</u>`, code, links, headings (`##` down), quotes,
lists, code blocks, scene breaks as `* * *`, line breaks as a `\` at the end
of the line, notes as footnotes (`[^1]`, defined at the end). Comments stay in
Inkwell: Markdown has no place for them. Empty paragraphs are left out.
Written and read back, a chapter comes out the same, its scene breaks and
notes keeping their ids (matched in order).

**Keeping in step.** `.inkwell-sync.json` in the folder lists the files
Inkwell wrote, the chapter in each and a hash of what was written. After a
save, chapters that changed are written again; a renamed or moved chapter's
file is renamed; a deleted chapter's file is removed. A file Inkwell didn't
write is never touched (a new file is named around it: `01 Hollowmere
(2).md`).

**Edits made elsewhere** are never written over. A file whose text no longer
matches its hash, and doesn't read the same as the chapter (spacing, line
endings and re-wrapped lines don't count), is listed in the dialog, the File
menu says "(2 changed)", and the binder shows a quiet line. For each:

- **Bring it in**: the file's text (and its title, status and synopsis)
  replace the chapter's; Inkwell's is kept as a snapshot first ("Before
  bringing in Markdown edits"), so nothing is lost. Its comments, if any, are
  dropped, as the dialog warns, and kept in the snapshot.
- **Keep Inkwell's**: the file is written over.

A deleted chapter whose file was edited elsewhere keeps its file: it's the
writer's now. Turning the folder off leaves the files where they are.

## Speed on big books

[dev/scale.test.ts](../../src/dev/scale.test.ts) builds a 40-chapter,
~100,000-word, 150-entry project ([dev/bigProject.ts](../../src/dev/bigProject.ts))
and times the paths that run as you type, printing a table. What keeps them
quick:

- **Who appears where** remembers each chapter's mentions per chapter object
  (one only changes when it's edited) and per set of names, and the whole
  answer per project object: editing one chapter re-reads just that chapter
  (about 2 ms instead of about 40 ms for the book), typing in an entry's
  summary or details reads nothing, and renaming one looks only for it. An
  edit that changes nothing in the answer gets the same object back, so the
  canvas isn't drawn a second time for it.
- **docToText** remembers each document's text (documents are replaced on
  edit, never changed in place).
- **The dossier's first mentions** are remembered per chapter and set of names.

Series: see [plans/series.md](../plans/series.md) for the data shape to keep
codex features compatible with several books sharing one codex.

