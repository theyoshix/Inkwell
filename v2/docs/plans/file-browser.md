# Plan: themed file browser and project library

Status: **deferred** until skins are designed. Recorded here so the pieces
built before then fit it.

## Why

New project, Open and Save as… use the OS folder picker (Tauri dialog plugin),
which is the last piece of native chrome a writer sees regularly.

## Shape

1. **Project library** (the common case): a themed screen listing recent and
   known projects with title, word count, chapter count and last edited. v1 had
   a "Project Dashboard" satellite window that did this. Opening a project
   from here needs no folder picker at all.
2. **Folder browser** (the rare case): a themed dialog that lists folders using
   the fs plugin (`readDir`), with breadcrumbs, quick locations (Documents,
   Desktop, the Inkwell projects folder), a "new folder" button, and
   project folders marked with their title.

## What to keep compatible now

- All folder picking goes through `ProjectRepository.pickFolder(title)` and
  `pickAndOpen()`. The themed browser replaces their Tauri implementations, and
  callers don't change.
- Keep a **recent projects list** (path, title, last opened) in app settings
  when we add settings storage; the library reads it.
- Permissions: the browser needs `fs:allow-read-dir` (already granted) and,
  for "new folder", `fs:allow-mkdir` (already granted). Reading folders
  outside the user's chosen scope may need the fs plugin's scope configured.

## Open questions

- Default projects folder (e.g. `Documents/Inkwell`)?
- Keep the OS picker as a "Browse with system dialog…" fallback?
