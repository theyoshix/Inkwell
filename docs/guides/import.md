# Importing a manuscript

File → **Import manuscript…** brings in a book written elsewhere: Word
(.docx), Markdown (.md), plain text (.txt), or a Scrivener project (see
[From Scrivener](#from-scrivener)).

## Choosing the file: the themed file browser

[ui/files](../../src/ui/files/FileBrowser.tsx) is Inkwell's own file browser,
in the skin's glass and fonts, with no OS dialog in sight. It has three kinds,
all with the same places, breadcrumbs and keys:

- **`browseForFile`**: opening a file (import, a skin file, a dictionary),
  described below.
- **`browseForFolder`**: choosing a folder (Open, New project, Save as…).
  Folders only; a click picks one, a double-click goes in. `describeFolder`
  marks folders (projects wear a book and say their title and counts, see
  [project-and-storage.md](project-and-storage.md#choosing-folders)), `check`
  says why a folder can't be chosen (Choose stays off and shows it), and with
  `chooseMarked` a double-click on a marked folder chooses it. With nothing
  picked, Choose takes the open folder.
- **`browseForSave`**: where to save a file (exports, through `saveFile` in
  ui/files). Folders and files of its type; a name field with its type beside
  it (the extension is added when missing; the name is selected without it,
  like the system dialog); clicking a file takes its name. Saving over a file
  asks in place: "“Draft.docx” is already here. Replace it?", and the button
  becomes **Replace**.
- **New folder** (folders and saving): a row at the top of the list, named in
  place; names Windows won't take are refused with the reason
  (`nameProblem`). Saving goes into the new folder; choosing picks it.

What it shares, for opening a file:

- **Places** on the left (Home, Documents, Desktop, Downloads, then every
  **drive**), **breadcrumbs**
  and an Up button (Backspace) on top, folders first, then only the files that
  fit (the rest are counted: "3 other files here can't be opened").
- Arrow keys move through the list; Enter opens a folder or the chosen file.
- **A preview of the chosen file** before you commit: for import, its words,
  chapters, and how they were found ("84,210 words · 32 chapters (split by
  Heading 1 paragraphs)"). A file that can't be read says why and Open stays off.
- It starts in the last folder you used, per kind (localStorage
  `inkwell:browse:last`, `…:last:folder`, `…:last:save`), else where the
  request says (`start`; projects start in Documents/Inkwell, which is also in
  the places as **Inkwell projects**), else Documents.
- **Use the system dialog…** is always there as a fallback, for those who'd
  rather. In the browser preview, which can't list folders, the file
  input is used instead (folders and saves have their own preview paths: the
  in-memory library and downloads).

**What browsing may see.** The browser reaches every drive, like Notepad
Omega's, but browsing alone never lets Inkwell read your files. The app's own
commands in [folders.rs](../../src-tauri/src/folders.rs) do the looking:
`list_folder` gives only names (and which are folders), `list_drives` the
drives, and `peek_project_file` reads only a project's own `project.json`,
`series.json` or `encryption.json`, for the marks. Inkwell may read and write
something only once you choose it: the browser asks the app to allow it
(`allowPath`, the `allow_path` command) as the OS dialog does by itself, and
opening a file reads it that way (`readChosenFile`; the file previewed in
import, a dictionary's other half beside it, a `.scrivx`'s `.scriv` folder).
New folder is `make_folder`. A grant can't take in a whole drive, the home
folder, the system's folders (Windows, Program Files, ProgramData), AppData
(app settings and the Startup folder) or a program or script file; the reason
shows in the browser (why: [security.md](security.md)). The system dialog's
picks are allowed by the dialog itself. The fs plugin's own read permissions
(`fs:allow-read-dir`, `fs:allow-read-file`) have no scope of their own: they
reach only what's been allowed and Documents/Inkwell.
Path and name helpers live in
[lib/platform/fileSystem.ts](../../src/lib/platform/fileSystem.ts).

## Reading it: chapters, styling, scene breaks

[parseManuscript.ts](../../src/features/import/parseManuscript.ts) is pure
(bytes in, chapters out) and finds chapters the way writers mark them:

- **Word**: paragraphs styled Heading 1 (or Title); text before the first
  becomes an "Opening" chapter if it has words. Runs keep italics and bold;
  entities are decoded. Read straight from word/document.xml (fflate), no
  Word needed.
- **Markdown**: the top heading level used (# if any, else ##), or the level
  below when the top one names parts; `*italic*`,
  `**bold**` kept.
- **Plain text**, and the fallback for the others: lines like "Chapter 3",
  "CHAPTER THREE: The Marsh", "Prologue", "Epilogue", "Part Two".
  Paragraphs are separated by blank lines (or by line breaks when a file has
  none).
- **Parts**: a "Part Two", "Act III" or "Book 1" heading with nothing written
  under it before the next chapter becomes a [part](canvas-and-writing.md#parts)
  (`foldParts`). With writing of its own it's a chapter.
- With no chapter markers at all, the file is one chapter named after it
  (`titleFromFileName`: "the-salt-road.md" → "The Salt Road").
- Lines like `***`, `###`, `---`, `~~~`, `§` become scene breaks (a
  horizontal rule).

## Bringing it in: the import dialog

[ImportDialog.tsx](../../src/features/import/ImportDialog.tsx) shows the
chapters found with their word counts, and the **names found** in the text
(the companion's name spotting, `namesIn`): tick the ones to add to the codex
and say what each is (character or place is guessed from how the name is
used). A shorter name that's part of a longer one ("Brask" in "Captain Brask")
joins it as an alias, with their mentions added up. Names mentioned three
times or more start ticked.

- **As a new project**: opens in memory like a new blank project; File → Save
  as… keeps it in a folder.
- **Into this project**: the chapters go after the ones already here. It's
  one undo step, but undo never takes writing away (see history.ts), so Ctrl+Z
  takes back everything else and the chapters stay until you delete them.

## From Scrivener

The same File → **Import manuscript…** reads a Scrivener project, as its
**.scrivx** file (inside the project's .scriv folder, desktop only) or a
**.zip** of it (a Scrivener backup, or the zipped folder; the only way in the
browser preview). [scrivener/scrivener.ts](../../src/features/import/scrivener/scrivener.ts)
is pure but for a reader of the project's files (`ScrivenerReader`), so the
folder and the zip are read alike (`zippedProject` unzips only the files it
needs, not PDFs or media), and both layouts are understood: Scrivener 3's
`Files/Data/<UUID>/content.rtf`, `synopsis.txt`, `notes.rtf`, and Scrivener
2's `Files/Docs/<ID>.rtf`, `<ID>_synopsis.txt`, `<ID>_notes.rtf`.

**The Draft (Manuscript) folder becomes chapters:**

- a document on its own is a chapter;
- a folder of documents is a chapter, its documents the scenes, joined by
  scene breaks; each scene's synopsis (or its title, unless it says nothing
  like "Scene 4") is its summary in the outline;
- a folder of folders is a [part](canvas-and-writing.md#parts) with the
  folder's name: what's inside is read the same way (its own text, if any, is
  a chapter); in a folder of parts, only the inner ones count;
- a paragraph of only `#` or `*` (or `***` and the like) is a scene break;
- a document with neither text nor synopsis is skipped; the trash is too.

Each chapter keeps the folder's (or document's) **synopsis** and **status**
("Revised Draft" → revising, "Done" / "Final" → done, else draft; with none, a
folder takes its least finished scene's). Text comes from the RTF
([scrivener/rtf.ts](../../src/features/import/scrivener/rtf.ts),
`rtfParagraphs`): paragraphs, italics and bold, special characters, link
words; font tables, pictures, headers and footnotes are skipped.

**Keywords** on chapters and scenes are listed in the import dialog with what
each becomes: a **plot thread** (tagging the chapter or scene), a **codex
entry** of a kind (linked to the chapters it's on), or left out. A keyword
named like a sketch or an entry starts as that kind; the rest start as
threads. A thread or entry the project already has, by name, is used rather
than made twice.

**Besides the draft:**

- a document's **notes** become a canvas note linked to its chapter;
- folders named like **Characters**, **Places** / **Settings**, **Items**,
  **Factions**, **Lore** / **World** (at the top or in Research) become codex
  entries of that kind (`sketchKindOf`): "Label: value" lines are details (a
  label alone on its line takes the lines after it), the rest the summary;
- the **Research** folder goes on the research shelf: text as quotes (the
  document's title as the source), pictures as images (shrunk as the shelf
  keeps them); PDFs and web pages are left out;
- a top-level **Notes** or **Ideas** folder becomes canvas notes;
- anything else (Front Matter, Template Sheets) is left out, and the dialog
  says so.

All of it goes in through one pure step,
[bringIn.ts](../../src/features/import/bringIn.ts) (`bringIn`), for a new
project or the open one alike (one undo step there, which leaves the
chapters, as above).
